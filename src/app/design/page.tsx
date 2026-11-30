"use client";

import { useState } from "react";

/**
 * 디자인 시스템 미리보기 (/design)
 * 토큰과 상태 규칙, 공통 컴포넌트를 실제 값으로 보여준다. 팀원에게 전달하는 스타일 가이드의 원본이다.
 */

const COLORS: { group: string; items: { token: string; hex: string; use: string }[] }[] = [
  {
    group: "바탕 · 면 · 선",
    items: [
      { token: "paper", hex: "#EDF2F9", use: "회로판·화면 바탕 (청사진 용지)" },
      { token: "paper-grid", hex: "#D9E3F0", use: "모눈 가는 선 (5mm)" },
      { token: "paper-grid-major", hex: "#C2D2E7", use: "모눈 굵은 선 (20mm)" },
      { token: "surface", hex: "#FFFFFF", use: "패널·카드" },
      { token: "surface-sunken", hex: "#F5F8FC", use: "패널 안 들어간 칸, 입력칸" },
      { token: "line", hex: "#D2DCEA", use: "구분선·테두리" },
      { token: "line-strong", hex: "#A7B8D0", use: "부품 외곽선, 강한 테두리" },
    ],
  },
  {
    group: "글자",
    items: [
      { token: "ink", hex: "#0F1B2D", use: "제목·본문" },
      { token: "ink-2", hex: "#3D4B62", use: "보조 본문" },
      { token: "ink-3", hex: "#66758C", use: "캡션·라벨" },
      { token: "ink-disabled", hex: "#A3AEBD", use: "비활성" },
    ],
  },
  {
    group: "포인트",
    items: [
      { token: "primary", hex: "#1E3A8A", use: "버튼·선택 (딥 네이비)" },
      { token: "primary-strong", hex: "#142A66", use: "버튼 누름·호버" },
      { token: "primary-soft", hex: "#E2E8F6", use: "선택된 칸 바탕" },
      { token: "accent", hex: "#F2B200", use: "강조·보상·전류 흐름 (노랑)" },
      { token: "accent-soft", hex: "#FFF3C7", use: "강조 바탕" },
      { token: "accent-ink", hex: "#5C4300", use: "노랑 위 글자" },
    ],
  },
  {
    group: "상태",
    items: [
      { token: "ok", hex: "#17845A", use: "정상 동작" },
      { token: "warn", hex: "#D9650B", use: "경고 (과전압·과부하 위험)" },
      { token: "danger", hex: "#CF3434", use: "위험 (단락·파손)" },
      { token: "wire-pos", hex: "#CF3434", use: "+ 쪽 도선" },
      { token: "wire-neg", hex: "#0F1B2D", use: "− 쪽 도선" },
    ],
  },
];

const TYPE = [
  { token: "display", px: 28, weight: 700, sample: "회로를 만들면 도면이 됩니다" },
  { token: "title", px: 20, weight: 700, sample: "자기유지 회로 (릴레이)" },
  { token: "lead", px: 16, weight: 600, sample: "전압은 전기를 밀어 주는 힘이에요" },
  { token: "body", px: 14, weight: 400, sample: "기동 버튼을 누르면 MC가 붙고, 손을 떼도 자기유지 접점으로 계속 동작합니다." },
  { token: "caption", px: 12, weight: 500, sample: "전기기능사 실기 · 시퀀스 기본" },
];

export default function DesignPage() {
  const [gray, setGray] = useState(false);
  return (
    <div className="min-h-screen bg-paper text-ink">
      <TitleBlock />
      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-6 pb-24 pt-10 md:px-10">
        <Section no="01" title="색" note="화면 코드에는 hex 대신 토큰 이름만 씁니다. 노랑은 '지금 흐르는 것·지금 할 것'에만 써서 의미를 지킵니다.">
          <div className="grid gap-8 md:grid-cols-2">
            {COLORS.map((g) => (
              <div key={g.group}>
                <Label>{g.group}</Label>
                <ul className="mt-2 divide-y divide-line rounded-md border border-line bg-surface">
                  {g.items.map((c) => (
                    <li key={c.token} className="flex items-center gap-3 px-3 py-2.5">
                      <span className="h-8 w-8 shrink-0 rounded-sm border border-line" style={{ background: c.hex }} />
                      <span className="w-36 shrink-0 font-mono text-caption text-ink">{c.token}</span>
                      <span className="w-20 shrink-0 font-mono text-caption text-ink-3">{c.hex}</span>
                      <span className="min-w-0 text-caption text-ink-2">{c.use}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section no="02" title="글자" note="Pretendard 5단계. 전압·전류·단자 번호 같은 수치는 JetBrains Mono 고정폭 숫자로 자리를 맞춥니다.">
          <ul className="divide-y divide-line rounded-md border border-line bg-surface">
            {TYPE.map((t) => (
              <li key={t.token} className="flex flex-col gap-1 px-4 py-4 md:flex-row md:items-baseline md:gap-6">
                <span className="w-32 shrink-0 font-mono text-caption text-ink-3">
                  {t.token} · {t.px}/{t.weight}
                </span>
                <span style={{ fontSize: t.px, fontWeight: t.weight }} className="leading-snug">
                  {t.sample}
                </span>
              </li>
            ))}
            <li className="flex flex-col gap-1 px-4 py-4 md:flex-row md:items-baseline md:gap-6">
              <span className="w-32 shrink-0 font-mono text-caption text-ink-3">mono · 수치</span>
              <span className="num text-title">
                9.00 V · 14.9 mA · 470 Ω · 0.13 W · <span className="text-ink-3">A1–A2 · 13–14 · 95–96</span>
              </span>
            </li>
          </ul>
        </Section>

        <Section no="03" title="간격 · 모서리 · 그림자" note="간격은 4px 단위. 모서리는 4px(작은 것)·8px(패널) 두 단계만. 그림자는 떠 있는 패널 하나에만 씁니다.">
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
                <Shape label="sm · 4px" className="rounded-sm" />
                <Shape label="md · 8px" className="rounded-md" />
              </div>
            </div>
            <div>
              <Label>그림자</Label>
              <div className="mt-3 flex gap-4">
                <Shape label="없음 (기본)" className="rounded-md" />
                <Shape label="panel" className="rounded-md shadow-panel" />
              </div>
            </div>
          </div>
        </Section>

        <Section no="04" title="아이콘" note="이모지와 마스코트 대신 24px 격자, 1.75px 선 아이콘 하나의 규칙으로 그립니다. 색은 글자색을 따릅니다.">
          <div className="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-6 md:grid-cols-10">
            {(Object.keys(ICONS) as IconName[]).map((name) => (
              <div key={name} className="flex flex-col items-center gap-2 bg-surface px-2 py-4">
                <Icon name={name} className="h-6 w-6 text-ink" />
                <span className="font-mono text-[11px] text-ink-3">{name}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section
          no="05"
          title="상태 규칙"
          note="색만으로 구분하지 않습니다. 선 두께·점선·표시 기호를 함께 바꿔서, 흑백으로 봐도 상태가 구분돼야 합니다."
          aside={
            <button onClick={() => setGray((g) => !g)} className={gray ? btn.primary : btn.secondary}>
              <Icon name="contrast" className="h-4 w-4" />
              흑백으로 보기 {gray ? "켜짐" : "꺼짐"}
            </button>
          }
        >
          <div style={{ filter: gray ? "grayscale(1)" : undefined }} className="overflow-x-auto rounded-md border border-line bg-surface">
            <StateTable />
          </div>
        </Section>

        <Section no="06" title="공통 컴포넌트" note="버튼·배지·패널·수치·진단 카드. 진단 카드는 '상태 · 원인 · 다음 행동' 3단으로 고정합니다.">
          <Components />
        </Section>

        <Section no="07" title="도면 모티브" note="회로판은 모눈 용지와 도면 테두리, 구역 번호, 표제란으로 감쌉니다. 다른 시뮬레이터와 한눈에 구분되는 VOLTAIC만의 얼굴입니다.">
          <DrawingSample />
        </Section>
      </main>
    </div>
  );
}

/* ── 머리: 도면 표제란 ── */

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
            회로를 만들면 도면이 되는 전기 시뮬레이터. 2D 사이트와 VR 실험실이 같은 규칙으로 보이도록 정한 색·글자·상태 기준입니다.
          </p>
        </div>
        <table className="w-full border-collapse font-mono text-caption md:w-auto">
          <tbody>
            {[
              ["문서", "DS-01"],
              ["판", "0.1 초안"],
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
      <path d="M7 9 H14 V19 H21" stroke="var(--color-accent)" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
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
          <span className="font-mono text-caption text-ink-3">{no}</span>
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
      <span className="font-mono text-caption text-ink-3">{label}</span>
    </div>
  );
}

/* ── 상태 규칙표 ── */

const STATES = ["기본", "호버", "선택", "연결 가능", "오류", "전류 흐름"] as const;
type State = (typeof STATES)[number];

const RULES: Record<"전선" | "단자" | "부품", Record<State, string>> = {
  전선: {
    기본: "2px 실선 · 극성 색",
    호버: "3px · 바깥 6px 연한 테두리",
    선택: "3px primary · 8px 바탕 띠",
    "연결 가능": "2px primary 점선 (6·4)",
    오류: "2px danger 짧은 점선 + ✕ 표시",
    "전류 흐름": "2px 극성 색 + 노랑 점 이동",
  },
  단자: {
    기본: "흰 원 · 1.5px ink-2",
    호버: "커짐 · 2px primary",
    선택: "primary 꽉 찬 원",
    "연결 가능": "primary 점선 고리",
    오류: "danger 꽉 찬 원 + ✕",
    "전류 흐름": "노랑 꽉 찬 원",
  },
  부품: {
    기본: "1px line-strong 외곽",
    호버: "1px ink-3 외곽",
    선택: "2px primary + 모서리 표시",
    "연결 가능": "1px primary 점선 외곽",
    오류: "2px danger 점선 + 경고 배지",
    "전류 흐름": "위쪽 3px 노랑 띠",
  },
};

function StateTable() {
  return (
    <table className="w-full min-w-[880px] border-collapse">
      <thead>
        <tr>
          <th className="w-20 border-b border-line px-3 py-2.5 text-left text-caption font-semibold text-ink-3" />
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
              <td key={s} className="border-b border-l border-line px-3 py-3 align-top">
                <svg viewBox="0 0 120 56" className="h-14 w-full" aria-label={`${kind} ${s}`}>
                  {kind === "전선" && <WireSample state={s} />}
                  {kind === "단자" && <TerminalSample state={s} />}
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

const c = (name: string) => `var(--color-${name})`;

function WireSample({ state }: { state: State }) {
  const d = "M8 40 H52 V16 H112";
  const base = { d, fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (state) {
    case "기본":
      return <path {...base} stroke={c("wire-pos")} strokeWidth={2} />;
    case "호버":
      return (
        <>
          <path {...base} stroke={c("line")} strokeWidth={8} />
          <path {...base} stroke={c("wire-pos")} strokeWidth={3} />
        </>
      );
    case "선택":
      return (
        <>
          <path {...base} stroke={c("primary-soft")} strokeWidth={10} />
          <path {...base} stroke={c("primary")} strokeWidth={3} />
        </>
      );
    case "연결 가능":
      return <path {...base} stroke={c("primary")} strokeWidth={2} strokeDasharray="6 4" />;
    case "오류":
      return (
        <>
          <path {...base} stroke={c("danger")} strokeWidth={2} strokeDasharray="2 3" />
          <g transform="translate(52 28)">
            <circle r={7} fill={c("danger")} />
            <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#fff" strokeWidth={1.75} strokeLinecap="round" />
          </g>
        </>
      );
    case "전류 흐름":
      return (
        <>
          <path {...base} stroke={c("wire-pos")} strokeWidth={2} />
          <path {...base} stroke={c("accent")} strokeWidth={4} strokeDasharray="2 14" style={{ animation: "flow 0.6s linear infinite" }} />
        </>
      );
  }
}

function TerminalSample({ state }: { state: State }) {
  const wire = <path d="M8 28 H48" stroke={c("line-strong")} strokeWidth={2} />;
  const body = <rect x="66" y="14" width="46" height="28" rx="4" fill={c("surface")} stroke={c("line-strong")} />;
  const at = { cx: 60, cy: 28 };
  const dot = (() => {
    switch (state) {
      case "기본":
        return <circle {...at} r={5} fill="#fff" stroke={c("ink-2")} strokeWidth={1.5} />;
      case "호버":
        return <circle {...at} r={7} fill="#fff" stroke={c("primary")} strokeWidth={2} />;
      case "선택":
        return <circle {...at} r={6} fill={c("primary")} />;
      case "연결 가능":
        return (
          <>
            <circle {...at} r={10} fill="none" stroke={c("primary")} strokeWidth={1.5} strokeDasharray="3 3" />
            <circle {...at} r={5} fill="#fff" stroke={c("primary")} strokeWidth={1.5} />
          </>
        );
      case "오류":
        return (
          <g transform="translate(60 28)">
            <circle r={7} fill={c("danger")} />
            <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#fff" strokeWidth={1.75} strokeLinecap="round" />
          </g>
        );
      case "전류 흐름":
        return <circle {...at} r={6} fill={c("accent")} stroke={c("accent-ink")} strokeWidth={1} />;
    }
  })();
  return (
    <>
      {wire}
      {body}
      {dot}
    </>
  );
}

function PartSample({ state }: { state: State }) {
  const box = { x: 30, y: 10, width: 60, height: 36, rx: 4, fill: c("surface") };
  const symbol = <path d="M40 28 H50 L54 21 L60 35 L66 21 L70 28 H80" fill="none" stroke={c("ink")} strokeWidth={1.75} strokeLinejoin="round" />;
  const frame = (() => {
    switch (state) {
      case "기본":
        return <rect {...box} stroke={c("line-strong")} strokeWidth={1} />;
      case "호버":
        return <rect {...box} stroke={c("ink-3")} strokeWidth={1} />;
      case "선택":
        return (
          <>
            <rect {...box} stroke={c("primary")} strokeWidth={2} />
            {[
              [26, 6, 1, 1],
              [94, 6, -1, 1],
              [26, 50, 1, -1],
              [94, 50, -1, -1],
            ].map(([x, y, sx, sy]) => (
              <path key={`${x}${y}`} d={`M${x} ${y + 6 * sy} V${y} H${x + 6 * sx}`} fill="none" stroke={c("primary")} strokeWidth={1.5} />
            ))}
          </>
        );
      case "연결 가능":
        return <rect {...box} stroke={c("primary")} strokeWidth={1} strokeDasharray="4 3" />;
      case "오류":
        return (
          <>
            <rect {...box} stroke={c("danger")} strokeWidth={2} strokeDasharray="4 3" />
            <g transform="translate(90 10)">
              <path d="M0 -8 L8 6 H-8 Z" fill={c("danger")} />
              <path d="M0 -3 V1.5 M0 3.8 V4" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" />
            </g>
          </>
        );
      case "전류 흐름":
        return (
          <>
            <rect {...box} stroke={c("line-strong")} strokeWidth={1} />
            <rect x={30} y={10} width={60} height={3} fill={c("accent")} />
          </>
        );
    }
  })();
  return (
    <>
      {frame}
      {symbol}
    </>
  );
}

/* ── 공통 컴포넌트 ── */

const btnBase = "inline-flex h-9 items-center justify-center gap-2 rounded-sm px-3.5 text-body font-semibold transition active:translate-y-px disabled:pointer-events-none";
const btn = {
  primary: `${btnBase} bg-primary text-primary-ink hover:bg-primary-strong`,
  secondary: `${btnBase} border border-line-strong bg-surface text-ink hover:border-ink-3`,
  ghost: `${btnBase} text-ink-2 hover:bg-surface-sunken hover:text-ink`,
  danger: `${btnBase} border border-danger bg-surface text-danger hover:bg-danger-soft`,
  accent: `${btnBase} bg-accent text-accent-ink hover:brightness-95`,
  disabled: `${btnBase} bg-surface-sunken text-ink-disabled`,
};

function Components() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="버튼" code="Button">
        <div className="flex flex-wrap gap-2">
          <button className={btn.primary}>
            <Icon name="play" className="h-4 w-4" />
            시뮬레이션 시작
          </button>
          <button className={btn.secondary}>
            <Icon name="undo" className="h-4 w-4" />
            되돌리기
          </button>
          <button className={btn.ghost}>도면 보기</button>
          <button className={btn.danger}>삭제</button>
          <button className={btn.accent}>다음 단계</button>
          <button className={btn.disabled} disabled>
            비활성
          </button>
        </div>
        <p className="mt-3 text-caption text-ink-3">
          primary는 한 화면에 하나. accent(노랑)는 &lsquo;지금 할 것&rsquo; 하나에만 씁니다.
        </p>
      </Panel>

      <Panel title="배지" code="Badge">
        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">전기기능사 실기</Badge>
          <Badge tone="primary">선택됨</Badge>
          <Badge tone="accent" icon="zap">
            통전 중
          </Badge>
          <Badge tone="ok" icon="check">
            정상
          </Badge>
          <Badge tone="warn" icon="alert">
            과전압 위험
          </Badge>
          <Badge tone="danger" icon="x">
            단락
          </Badge>
        </div>
      </Panel>

      <Panel title="수치" code="Readout">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-4">
          <Readout label="전압" value="9.00" unit="V" />
          <Readout label="전류" value="14.9" unit="mA" active />
          <Readout label="저항" value="470" unit="Ω" />
          <Readout label="전력" value="0.13" unit="W" />
        </div>
        <p className="mt-3 text-caption text-ink-3">지금 보고 있는 수치는 위쪽 노랑 띠로 표시합니다.</p>
      </Panel>

      <Panel title="구분 선택" code="Segmented">
        <Segmented options={["회로 만들기", "회로도 (KS/IEC)", "BOM"]} />
        <div className="mt-4">
          <Segmented options={["1.5V", "3V", "6V", "9V", "12V"]} mono />
        </div>
      </Panel>

      <div className="lg:col-span-2">
        <Panel title="진단 카드" code="Diagnostic">
          <div className="grid gap-4 md:grid-cols-2">
            <Diagnostic
              tone="danger"
              status="단락: 배터리 양 끝이 바로 이어졌어요"
              cause="BT1 + 단자와 − 단자 사이에 부품 없이 전선(w3)만 있어서 전류가 한꺼번에 흘러요."
              action="w3 전선 지우기"
            />
            <Diagnostic
              tone="warn"
              status="과전압: 꼬마전구에 정격보다 높은 전압"
              cause="L1은 3V용인데 6V가 걸려 있어요. 오래 켜면 필라멘트가 끊어질 수 있어요."
              action="10Ω 저항 직렬로 추가"
            />
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Panel({ title, code, children }: { title: string; code: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="text-body font-semibold">{title}</span>
        <span className="font-mono text-caption text-ink-3">{code}</span>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

type Tone = "neutral" | "primary" | "accent" | "ok" | "warn" | "danger";
const TONE: Record<Tone, string> = {
  neutral: "border-line-strong bg-surface text-ink-2",
  primary: "border-primary bg-primary-soft text-primary",
  accent: "border-accent bg-accent-soft text-accent-ink",
  ok: "border-ok bg-ok-soft text-ok",
  warn: "border-warn bg-warn-soft text-warn",
  danger: "border-danger bg-danger-soft text-danger",
};

function Badge({ tone, icon, children }: { tone: Tone; icon?: IconName; children: React.ReactNode }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1 rounded-sm border px-2 text-caption font-semibold ${TONE[tone]}`}>
      {icon && <Icon name={icon} className="h-3.5 w-3.5" />}
      {children}
    </span>
  );
}

function Readout({ label, value, unit, active }: { label: string; value: string; unit: string; active?: boolean }) {
  return (
    <div className={`relative bg-surface px-3 py-2.5 ${active ? "bg-accent-soft/40" : ""}`}>
      {active && <span className="absolute inset-x-0 top-0 h-[3px] bg-accent" />}
      <p className="text-caption text-ink-3">{label}</p>
      <p className="num mt-0.5 text-title font-semibold">
        {value}
        <span className="ml-1 text-body font-normal text-ink-3">{unit}</span>
      </p>
    </div>
  );
}

function Segmented({ options, mono }: { options: string[]; mono?: boolean }) {
  const [at, setAt] = useState(0);
  return (
    <div className="inline-flex rounded-sm border border-line-strong bg-surface-sunken p-0.5">
      {options.map((o, i) => (
        <button
          key={o}
          onClick={() => setAt(i)}
          className={`h-8 rounded-[3px] px-3 text-body font-medium transition ${mono ? "num" : ""} ${
            i === at ? "bg-surface text-ink shadow-[0_0_0_1px_var(--color-line-strong)]" : "text-ink-3 hover:text-ink"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function Diagnostic({ tone, status, cause, action }: { tone: "danger" | "warn"; status: string; cause: string; action: string }) {
  const color = tone === "danger" ? "text-danger" : "text-warn";
  return (
    <div className={`rounded-md border bg-surface ${tone === "danger" ? "border-danger" : "border-warn"}`}>
      <div className={`flex items-start gap-2.5 border-b px-4 py-3 ${tone === "danger" ? "border-danger-soft bg-danger-soft" : "border-warn-soft bg-warn-soft"}`}>
        <Icon name={tone === "danger" ? "x" : "alert"} className={`mt-0.5 h-4 w-4 shrink-0 ${color}`} />
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-wide text-ink-3">상태</p>
          <p className={`text-body font-semibold ${color}`}>{status}</p>
        </div>
      </div>
      <div className="px-4 py-3">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wide text-ink-3">원인</p>
        <p className="mt-0.5 text-body text-ink-2">{cause}</p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wide text-ink-3">다음 행동</p>
        <button className={btn.primary}>{action}</button>
      </div>
    </div>
  );
}

/* ── 도면 모티브 ── */

function DrawingSample() {
  const cols = ["A", "B", "C", "D", "E", "F"];
  const rows = ["1", "2", "3", "4"];
  return (
    <div className="overflow-hidden rounded-md border border-line-strong bg-surface p-3">
      <div className="relative border-2 border-ink">
        {/* 구역 번호 */}
        <div className="grid grid-cols-6 border-b border-ink font-mono text-caption text-ink-3">
          {cols.map((col, i) => (
            <span key={col} className={`py-1 text-center ${i ? "border-l border-ink/30" : ""}`}>
              {col}
            </span>
          ))}
        </div>
        <div className="flex">
          <div className="flex w-6 flex-col border-r border-ink font-mono text-caption text-ink-3">
            {rows.map((r, i) => (
              <span key={r} className={`flex flex-1 items-center justify-center py-8 ${i ? "border-t border-ink/30" : ""}`}>
                {r}
              </span>
            ))}
          </div>
          <div className="blueprint relative flex-1">
            <svg viewBox="0 0 640 320" className="h-auto w-full">
              {/* 배터리 → 스위치 → 저항 → LED */}
              <path d="M120 240 V100 H250" fill="none" stroke={c("wire-pos")} strokeWidth={2} />
              <path d="M310 100 H380" fill="none" stroke={c("wire-pos")} strokeWidth={2} />
              <path d="M460 100 H520 V160" fill="none" stroke={c("wire-pos")} strokeWidth={2} />
              <path d="M520 220 V280 H120 V260" fill="none" stroke={c("wire-neg")} strokeWidth={2} />
              <path d="M120 240 V100 H250 M310 100 H380 M460 100 H520 V160" fill="none" stroke={c("accent")} strokeWidth={4} strokeDasharray="2 14" style={{ animation: "flow 0.6s linear infinite" }} />
              {/* 배터리 */}
              <g stroke={c("ink")} strokeWidth={2}>
                <path d="M100 240 H140" />
                <path d="M108 260 H132" strokeWidth={4} />
              </g>
              <text x="150" y="256" className="num" fontSize="13" fill={c("ink")}>BT1 9V</text>
              {/* 스위치 */}
              <circle cx="250" cy="100" r="4" fill={c("surface")} stroke={c("ink")} strokeWidth={2} />
              <circle cx="310" cy="100" r="4" fill={c("surface")} stroke={c("ink")} strokeWidth={2} />
              <path d="M254 98 L304 84" stroke={c("ink")} strokeWidth={2} />
              <text x="262" y="72" className="num" fontSize="13" fill={c("ink")}>SW1</text>
              {/* 저항 */}
              <path d="M380 100 H392 L398 88 L410 112 L422 88 L434 112 L446 88 L452 100 H460" fill="none" stroke={c("ink")} strokeWidth={2} strokeLinejoin="round" />
              <text x="396" y="134" className="num" fontSize="13" fill={c("ink")}>R1 470Ω</text>
              {/* LED */}
              <path d="M505 160 H535 L520 186 Z" fill={c("surface")} stroke={c("ink")} strokeWidth={2} strokeLinejoin="round" />
              <path d="M505 188 H535 M520 186 V220" stroke={c("ink")} strokeWidth={2} />
              <path d="M542 166 L556 156 M548 176 L562 166" stroke={c("accent")} strokeWidth={2} strokeLinecap="round" />
              <text x="546" y="206" className="num" fontSize="13" fill={c("ink")}>LED1</text>
              {/* 전선 번호 */}
              {[
                [180, 94, "1"],
                [340, 94, "2"],
                [490, 94, "3"],
                [320, 274, "0"],
              ].map(([x, y, n]) => (
                <text key={String(n)} x={Number(x)} y={Number(y)} className="num" fontSize="11" fill={c("ink-3")}>
                  {n}
                </text>
              ))}
            </svg>
            {/* 표제란 */}
            <table className="absolute bottom-0 right-0 border-collapse bg-surface font-mono text-[11px]">
              <tbody>
                <tr>
                  <td className="border border-ink px-2 py-1 text-ink-3">도면</td>
                  <td className="border border-ink px-2 py-1 font-semibold text-ink" colSpan={3}>
                    손전등 회로
                  </td>
                </tr>
                <tr>
                  <td className="border border-ink px-2 py-1 text-ink-3">번호</td>
                  <td className="border border-ink px-2 py-1 text-ink">E-101</td>
                  <td className="border border-ink px-2 py-1 text-ink-3">척도</td>
                  <td className="border border-ink px-2 py-1 text-ink">NTS</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 아이콘: 24px 격자, 1.75px 선 ── */

const ICONS = {
  zap: "M13 2 L4 14 H12 L11 22 L20 10 H12 Z",
  battery: "M3 8 H17 V16 H3 Z M17 11 H20 V13 H17 M7 10 V14 M10 10 V14",
  bulb: "M9 18 H15 M10 21 H14 M12 3 A6 6 0 0 0 8 13.5 C8.8 14.4 9 15 9 16 H15 C15 15 15.2 14.4 16 13.5 A6 6 0 0 0 12 3 Z",
  resistor: "M2 12 H6 L8 8 L11 16 L14 8 L17 16 L18 12 H22",
  switch: "M3 16 H7 M17 16 H21 M7 16 L16 9 M17 16 A0.5 0.5 0 1 0 17 16.01",
  play: "M7 4 L19 12 L7 20 Z",
  undo: "M9 14 L4 9 L9 4 M4 9 H15 A5 5 0 0 1 15 19 H11",
  check: "M5 12.5 L10 17 L19 7",
  x: "M6 6 L18 18 M18 6 L6 18",
  alert: "M12 3 L22 20 H2 Z M12 10 V14 M12 17 V17.5",
  ruler: "M3 17 L17 3 L21 7 L7 21 Z M7 13 L9 15 M10 10 L12 12 M13 7 L15 9",
  grid: "M3 3 H21 V21 H3 Z M9 3 V21 M15 3 V21 M3 9 H21 M3 15 H21",
  layers: "M12 3 L21 8 L12 13 L3 8 Z M3 13 L12 18 L21 13",
  meter: "M4 15 A8 8 0 0 1 20 15 M12 15 L16 9 M4 19 H20",
  file: "M6 3 H14 L19 8 V21 H6 Z M14 3 V8 H19 M9 13 H16 M9 17 H14",
  contrast: "M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 Z M12 3 V21",
  book: "M4 4 H10 A2 2 0 0 1 12 6 V20 A2 2 0 0 0 10 18 H4 Z M20 4 H14 A2 2 0 0 0 12 6 V20 A2 2 0 0 1 14 18 H20 Z",
  target: "M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 Z M12 8 A4 4 0 1 0 12 16 A4 4 0 1 0 12 8 Z M12 11.5 V12.5",
  wrench: "M14.5 4 A4.5 4.5 0 0 0 10 10 L4 16 L8 20 L14 14 A4.5 4.5 0 0 0 20 9.5 L17 12 L13 11 L12 7 Z",
  share: "M8 12 L16 7 M8 12 L16 17 M6 12 A2 2 0 1 0 6 12.01 M18 6 A2 2 0 1 0 18 6.01 M18 18 A2 2 0 1 0 18 18.01",
} as const;
type IconName = keyof typeof ICONS;

function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

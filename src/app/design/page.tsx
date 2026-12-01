"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  DEFAULT_SETUP,
  OHM_OPTIONS,
  SCENARIOS,
  VOLT_OPTIONS,
  flowSpeed,
  fmtA,
  fmtV,
  fmtW,
  fmtmA,
  ohmLabel,
  simulate,
  step,
  type Issue,
  type Level,
  type Ohms,
  type Result,
  type Setup,
} from "./circuit";
import { sfx, soundStore } from "./sound";
import { FDEF, GRID, LEAD, SAMPLE, cleanLayout, runFree, termKey, termPos, unconnected, wirePaths, wirePoints, type FCircuit, type FPart, type FType, type Term } from "./freeCircuit";
import { DEVICES, Q01, SOCKET_ROWS, validateExam, type Device, type PinRole } from "./exam/exam";
import { CHECKS, SEQ_START, evaluate, observed, settle, type SeqOut, type SeqState } from "./exam/sequence";
import { VOLTAIC_WIRE_ENGINE_V4, buildVoltaicWirePathV4, wireLayersForPath, type WireType } from "./wire";

// 3D 뷰어는 브라우저에서만 그린다
const PartViewer3D = dynamic(() => import("./PartViewer3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 부품 불러오는 중…</div>,
});

const PrintAssembly3D = dynamic(() => import("./PrintAssembly3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">받침판 불러오는 중…</div>,
});

/**
 * 디자인 시스템 미리보기 (/design)
 * 초보자용 VOLTAIC의 색·글자·상태·컴포넌트를 실제 값으로 보여준다. 팀원에게 전달하는 스타일 가이드의 원본이다.
 */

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
      { name: "경고 (주황)", token: "warn", hex: "#EE7A12", use: "끊긴 곳, 덜 닫힌 회로, 주의" },
      { name: "위험 (빨강)", token: "danger", hex: "#D93636", use: "합선, 부품이 망가질 때" },
      { name: "기본 전선", token: "wire", hex: "#2B3A55", use: "아직 전기가 안 흐르는 전선" },
      { name: "전류 (노랑)", token: "flow", hex: "#F5B800", use: "전기가 흐를 때 전선 위를 달리는 번개" },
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

/** 부품은 실물 3D 그림(public/parts/*.png). VR과 같은 모델을 같은 조명·각도로 찍었다. */
const PART_ICONS = [
  ["battery_9v", "건전지 9V"],
  ["battery_3v", "건전지 묶음"],
  ["slideSwitch", "밀기 스위치"],
  ["toggleSwitch", "젖히기 스위치"],
  ["pushButton_tactile", "누름 버튼"],
  ["pushButton_22mm", "PB 누름 버튼"],
  ["resistor", "저항"],
  ["potentiometer", "가변 저항"],
  ["led", "LED"],
  ["lamp", "꼬마전구"],
  ["pilotLamp", "표시등"],
  ["buzzer", "부저"],
  ["dcMotor", "모터"],
  ["servo", "서보 모터"],
  ["diode", "다이오드"],
  ["capacitor", "콘덴서"],
  ["cds", "빛 센서"],
  ["fuse", "퓨즈"],
  ["breaker", "차단기"],
  ["emergencyStop", "비상 정지"],
  ["voltmeter", "전압계"],
  ["ammeter", "전류계"],
  ["breadboard", "브레드보드"],
  ["breadboard_link", "점퍼 전선"],
] as const;

/** 상태 표시: 색과 모양이 둘 다 달라 흑백에서도 구분된다 */
const TONES: { tone: Level; name: string; shape: string }[] = [
  { tone: "ok", name: "성공", shape: "초록 동그라미 · 체크" },
  { tone: "warn", name: "경고", shape: "주황 세모 · 느낌표" },
  { tone: "danger", name: "위험", shape: "빨강 팔각형 · 엑스" },
  { tone: "info", name: "알림", shape: "네이비 동그라미 · i" },
];

/** 직접 그린 상태 아이콘. 경고는 노랑(전류)과 헷갈리지 않게 주황 세모. */
function ToneIcon({ tone, size = 20 }: { tone: Level; size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden className="shrink-0">
      {tone === "ok" && (
        <>
          <circle cx="10" cy="10" r="9" fill={v("ok")} />
          <path d="M5.8 10.3 L8.6 13 L14.2 7.2" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {tone === "warn" && (
        <>
          <path d="M10 1.8 L18.6 17 a1 1 0 0 1 -0.9 1.5 H2.3 a1 1 0 0 1 -0.9 -1.5 Z" fill={v("warn")} strokeLinejoin="round" />
          <path d="M10 7.2 V11.6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="10" cy="14.9" r="1.3" fill="#fff" />
        </>
      )}
      {tone === "danger" && (
        <>
          <path d="M6.3 1 H13.7 L19 6.3 V13.7 L13.7 19 H6.3 L1 13.7 V6.3 Z" fill={v("danger")} />
          <path d="M6.8 6.8 L13.2 13.2 M13.2 6.8 L6.8 13.2" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {tone === "info" && (
        <>
          <circle cx="10" cy="10" r="9" fill={v("primary")} />
          <circle cx="10" cy="6" r="1.3" fill="#fff" />
          <path d="M10 9 V14.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** 실물 부품 그림 */
function PartIcon({ id, size = 40, lit = false, className = "" }: { id: string; size?: number; lit?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/parts/${id}${lit ? "-on" : ""}.png`}
      alt=""
      width={size}
      height={size}
      draggable={false}
      className={`shrink-0 select-none object-contain ${className}`}
      style={lit ? { filter: "drop-shadow(0 0 6px rgb(255 70 50 / 0.75))" } : undefined}
    />
  );
}

/** SVG 안에 실물 부품 그림을 가운데 기준으로 놓는다 */
function PartImg({ id, cx, cy, size }: { id: string; cx: number; cy: number; size: number }) {
  return <image href={`/parts/${id}.png`} x={cx - size / 2} y={cy - size / 2} width={size} height={size} />;
}

export default function DesignPage() {
  const [gray, setGray] = useState(false);
  return (
    <div className="min-h-screen bg-paper text-ink">
      <TitleBlock />
      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-6 pb-24 pt-10 md:px-10">
        <Section no="00" title="서비스 흐름" note="VOLTAIC은 VR 실습에 들어가기 전에 공부하고, 연습하고, 실제로 하면 위험한 실수를 먼저 시뮬레이션해 보는 곳입니다. 모든 화면은 이 흐름 안 어딘가에 있습니다.">
          <Journey />
        </Section>

        <Section no="01" title="색" note="색마다 뜻을 하나만 줍니다. 노랑은 전기(전류), 주황은 경고, 빨강은 위험, 초록은 성공, 네이비는 버튼과 선택.">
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

        <Section
          no="01·2"
          title="전선 색"
          note="전선은 한국전기설비규정 KEC 121.2 식별 색을 따릅니다. 색은 전선의 역할을 말하고, 전류·경고·오류는 그 위에 겹쳐 보여 줍니다. 잘못된 전선만 형광핑크로 바뀌고 빛이 번지며 깜빡입니다."
        >
          <WireGuide />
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
            <li className="flex flex-col gap-3 px-4 py-4 md:flex-row md:gap-6">
              <span className="w-32 shrink-0 text-caption text-ink-3">수치 표기 규칙</span>
              <div className="grid flex-1 gap-4 md:grid-cols-[auto_1fr]">
                <div className="flex gap-px overflow-hidden rounded-sm border border-line bg-line">
                  {[
                    ["미는 힘", "8.97", "V"],
                    ["흐르는 양", "14.8", "mA"],
                    ["저항 열", "0.10", "W"],
                  ].map(([k, n, u]) => (
                    <div key={k} className="w-28 bg-surface px-3 py-2">
                      <p className="text-caption font-semibold text-ink-2">{k}</p>
                      <p className="num mt-1 text-[22px] font-semibold leading-none tabular-nums">
                        {n}
                        <span className="ml-1 text-body font-medium text-ink-3">{u}</span>
                      </p>
                    </div>
                  ))}
                </div>
                <ul className="flex flex-col gap-1 text-caption text-ink-2">
                  <li>· 숫자는 고정폭(JetBrains Mono), 자리가 흔들리지 않게</li>
                  <li>· 단위는 숫자보다 한 단계 작고 옅게, 한 칸 띄움</li>
                  <li>· 전압 소수 둘째 자리, 전류는 mA 소수 한 자리, 전력 소수 둘째 자리</li>
                  <li>· 라벨은 숫자 위 12px, 이름 먼저 · 단위 이름은 옅게</li>
                  <li>· 숫자 칸끼리는 1px 선으로 붙이고 안쪽 여백 12px</li>
                  <li>· 경고·위험일 때는 숫자 색만 바꾸고 크기는 그대로</li>
                </ul>
              </div>
            </li>
            <li className="flex flex-col gap-1 px-4 py-4 md:flex-row md:items-baseline md:gap-6">
              <span className="w-32 shrink-0 text-caption text-ink-3">숫자</span>
              <span className="text-title">
                미는 힘 <span className="num font-semibold">9.00</span> <span className="text-body text-ink-3">V</span>
                <span className="mx-3 text-line-strong">|</span>
                흐르는 양 <span className="num font-semibold">14.8</span> <span className="text-body text-ink-3">mA</span>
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

        <Section
          no="04"
          title="아이콘"
          note="부품은 실물 그대로 보여 줍니다. VR과 같은 3D 모델을 같은 조명, 같은 각도로 찍은 그림이라 화면에서 본 부품을 VR과 실제 부품 상자에서 바로 알아봅니다. 상태는 직접 그린 네 가지 모양으로만 표시하고, 경고는 노랑(전류)과 헷갈리지 않게 주황 세모입니다."
        >
          <Label>부품 · 실물 3D 그림</Label>
          <div className="mt-2 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-6 lg:grid-cols-8">
            {PART_ICONS.map(([id, name]) => (
              <div key={id} className="flex flex-col items-center gap-1.5 bg-surface px-2 pb-3 pt-2">
                <PartIcon id={id} size={64} />
                <span className="text-caption text-ink-2">{name}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1fr]">
            <div>
              <Label>상태 표시 · 직접 그린 모양 4가지</Label>
              <div className="mt-2 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
                {TONES.map((t) => (
                  <div key={t.tone} className="flex items-center gap-2.5 bg-surface px-3 py-2.5">
                    <ToneIcon tone={t.tone} />
                    <span className="min-w-0">
                      <span className="block text-body font-semibold">{t.name}</span>
                      <span className="block text-caption text-ink-3">{t.shape}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <Label>켜진 모습</Label>
              <div className="mt-2 flex items-center gap-5 rounded-md border border-line bg-surface px-4 py-2">
                <span className="flex items-center gap-2 text-caption text-ink-3">
                  <PartIcon id="led" size={48} /> 꺼짐
                </span>
                <span className="flex items-center gap-2 text-caption font-semibold text-ink">
                  <PartIcon id="led" size={48} lit /> 켜짐
                </span>
                <span className="flex items-center gap-2 text-caption font-semibold text-ink">
                  <PartIcon id="lamp" size={48} lit /> 켜짐
                </span>
              </div>
            </div>
          </div>
        </Section>

        <Section
          no="05"
          title="상태 규칙"
          note="색만 바꾸지 않고 두께·점선·표시를 같이 바꿉니다. 흑백으로 봐도 구분돼야 합니다."
          aside={
            <button onClick={() => setGray((g) => !g)} className={gray ? btn.primary : btn.secondary}>
              ◐ 흑백으로 보기 {gray ? "켜짐" : "꺼짐"}
            </button>
          }
        >
          <div style={{ filter: gray ? "grayscale(1)" : undefined }} className="overflow-x-auto rounded-md border border-line bg-surface">
            <StateTable />
          </div>
        </Section>

        <Section
          no="06"
          title="바로 보이는 피드백"
          note="가운데를 가리는 창이나 눌러야 닫히는 알림은 쓰지 않습니다. 회로판 위쪽 상태 줄이 늘 지금 상황을 한 줄로 말하고, 문제가 난 부품 바로 옆에 작은 꼬리표가 붙었다가 고치면 저절로 사라집니다."
        >
          <Feedback />
        </Section>

        <Section no="07" title="공통 컴포넌트" note="버튼, 숫자 칸, 건전지 고르기, 진단 카드. 진단 카드는 '무슨 일 · 왜 · 이렇게 해 보세요' 세 칸이고 모두 쉬운 말로 씁니다.">
          <Components />
        </Section>

        <Section no="08" title="회로 작업판" note="정해진 손전등 회로로 실험하는 작업판입니다. 아래 실험 조건을 바꾸면 전원이 먼저 꺼지고, 제어반 PB1을 눌러야 회로도에 전기가 흐릅니다. 지금 상태는 RL·GL 램프로, 전기가 지나가는 순서는 ①②③ 번호로 보여 줍니다.">
          <Board />
        </Section>

        <Section
          no="08·2"
          title="자유 회로도"
          note="부품을 직접 놓고 단자끼리 이어 보는 편집기입니다. 잇는 동안에는 지나간 길이 화살표 점선으로 따라오고, 단자에 놓으면 90° 직각 전선이 됩니다. 급하게 놓아 흐트러져도 '깔끔하게 정리' 한 번이면 격자에 맞춰 정돈됩니다. 부품을 바꾸면 전원이 먼저 꺼지고, PB1을 눌러야 전기가 흐릅니다."
        >
          <FreeBoard />
        </Section>

        <Section
          no="08·3"
          title="병목 보기 (미리보기)"
          note="회로에서 전압을 가장 많이 쓰는 곳을 남색 띠로 조용히 감싸 주는 보기 모드입니다. 설명 없이도 '여기가 핵심 부하구나'를 짚게 합니다. 저항값을 바꿔 보면 주인공이 바뀌는 걸 볼 수 있어요."
        >
          <Bottleneck />
        </Section>

        <Section no="09" title="수업 · 연습" note="수업은 늘 같은 다섯 걸음으로 진행합니다. 퀴즈는 고르는 즉시 맞았는지 보여 주고, 틀려도 다시 고를 수 있습니다.">
          <Learning />
        </Section>

        <Section no="10" title="부품 주문" note="만든 회로에 필요한 부품을 그대로 장바구니로 옮깁니다. 이름은 쉽게, 규격은 한 줄로, 값은 원 단위로 보여 줍니다.">
          <Order />
        </Section>

        <Section no="11" title="실무형 회로도" note="실제 현장 회로도는 기호로 그립니다. 처음 보는 사람도 읽을 수 있게 그림과 회로도를 나란히 놓고, 기호마다 실제 모습과 한글 이름을 붙입니다.">
          <Schematic />
        </Section>

        <Section no="12" title="3D 부품 보기 · 결합" note="VR 실험실과 같은 3D 모델을 씁니다. 먼저 부품을 돌려 보며 생김새를 익히고, 3D 프린터로 뽑은 받침판에 하나씩 끼워 회로를 완성합니다. 받침판은 STL로 받아 직접 출력할 수 있습니다.">
          <Assembly />
          <PrintBuild />
        </Section>

        <Section no="13" title="위험 시뮬레이션" note="일어날 수 있는 위험한 실수를 모두 여기서 먼저 해 봅니다. 숫자는 계산 엔진이 실제로 계산한 값이고, 한계와 견준 정도를 게이지로 보여 줍니다. 작업판에서 해 보기를 누르면 그 실수가 회로 작업판에 그대로 걸립니다.">
          <Danger />
        </Section>

        <Section no="14" title="VR 입장 준비" note="공부·연습·위험 테스트를 마치면 VR 실험실 문이 열립니다. 남은 것이 무엇인지 한눈에 보이게 합니다.">
          <VrReady />
        </Section>

        <Section
          no="15"
          title="전기기능사 회로도 부품"
          note="전기기능사 화면(/exam)에 쓰는 부품입니다. 배선 검증은 문제 풀이가 아니라 도면 위에서 직접 돌려 보는 것입니다. 시험판을 조작하면 회로도 선을 따라 전류가 흐르고, 접점이 붙고, 코일과 램프가 동작합니다. 실제로 확인한 동작에는 체크가 남습니다."
        >
          <ExamParts />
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
        <div className="flex flex-col items-start gap-3 md:items-end">
        <SoundToggle />
        <table className="w-full border-collapse text-caption md:w-auto">
          <tbody>
            {[
              ["문서", "스타일 가이드 01"],
              ["판", "0.3 초안"],
              ["날짜", "2026-12-01"],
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
      </div>
    </header>
  );
}

function SoundToggle() {
  const muted = useSyncExternalStore(soundStore.subscribe, soundStore.get, soundStore.getServer);
  return (
    <button
      onClick={soundStore.toggle}
      className={`v-press inline-flex h-8 items-center gap-2 rounded-sm border px-3 text-caption font-semibold ${muted ? "border-line text-ink-3" : "border-primary bg-primary-soft text-primary"}`}
      aria-pressed={!muted}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
        <path d="M2 6 H5 L9 2.5 V13.5 L5 10 H2 Z" fill="currentColor" />
        {muted ? <path d="M11 6 L15 10 M15 6 L11 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /> : <path d="M11.2 5.2 a4 4 0 0 1 0 5.6 M13 3.5 a6.5 6.5 0 0 1 0 9" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />}
      </svg>
      효과음 {muted ? "꺼짐" : "켜짐"}
    </button>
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

/* ── 상태 규칙표 ── */

const STATES = ["기본", "마우스 올림", "선택", "이을 수 있음", "경고", "위험", "전류 흐름", "완성"] as const;
type State = (typeof STATES)[number];

const RULES: Record<"전선" | "단자" | "부품", Record<State, string>> = {
  전선: {
    기본: "3px 진한 남색",
    "마우스 올림": "4px 밝은 네이비 + 옅은 띠",
    선택: "4px 네이비 + 넓은 띠",
    "이을 수 있음": "3px 네이비 점선",
    경고: "3px 주황 점선 + ! 표시",
    위험: "4px 빨강 + ✕ 표시",
    "전류 흐름": "3px 남색 위로 노란 번개가 달림",
    완성: "4px 초록 + 노란 번개",
  },
  단자: {
    기본: "흰 원 + −/+ 글자",
    "마우스 올림": "커지고 네이비 테두리",
    선택: "네이비로 꽉 참",
    "이을 수 있음": "네이비 고리가 숨 쉬듯 깜빡",
    경고: "주황 점선 고리 · 아직 안 이어짐",
    위험: "빨강으로 꽉 참 + ✕",
    "전류 흐름": "전선과 이어진 곳이 노란 번개로 바뀜",
    완성: "초록으로 꽉 참",
  },
  부품: {
    기본: "1px 테두리",
    "마우스 올림": "떠오름(그림자) + 네이비 테두리",
    선택: "2px 네이비 + 모서리 표시",
    "이을 수 있음": "네이비 점선 테두리",
    경고: "2px 주황 점선 + ! 꼬리표",
    위험: "2px 빨강 + ✕ 꼬리표",
    "전류 흐름": "테두리 없이 불이 켜짐",
    완성: "테두리 없이 불이 켜짐 + ✓",
  },
};

const v = (name: string) => `var(--color-${name})`;

function StateTable() {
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

/** 전선을 따라 달리는 노란 번개 (번개는 늘 똑바로 서 있고, 움직임으로 방향을 보여 준다) */
function Bolts({ d, dur = 1.6, count = 3 }: { d: string; dur?: number; count?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <>
      <path id={id} d={d} fill="none" stroke="none" />
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d="M1.5 -8 L-5 1.5 H-0.5 L-1.5 8 L5 -1.5 H0.5 Z" fill={v("flow")} stroke={v("flow-ink")} strokeWidth={1.1} strokeLinejoin="round">
          <animateMotion dur={`${dur}s`} begin={`${(-i * dur) / count}s`} repeatCount="indefinite">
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
      {kind === "warn" && <path d="M0 -4 V1 M0 3.6 V4" stroke="#fff" strokeWidth={2} strokeLinecap="round" />}
      {kind === "ok" && <path d="M-3.5 0 L-1 2.5 L3.5 -2.5" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

function WireSample({ state }: { state: State }) {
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
          <Bolts d={d} />
        </>
      );
    case "완성":
      return (
        <>
          <path {...base} stroke={v("wire-done")} strokeWidth={4} />
          <Bolts d={d} />
        </>
      );
  }
}

function TerminalSample({ state }: { state: State }) {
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
        // 전선과 단자가 만나는 이음 자리를 노란 번개로
        return <BoltMark x={56} y={30} />;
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

/** 전선과 단자가 이어진 자리에 붙는 노란 번개 (전기가 들어가는 중) */
function BoltMark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M2.5 -12 L-7.5 2 H-1 L-2.5 12 L7.5 -2 H1 Z" fill={v("flow")} stroke={v("flow-ink")} strokeWidth={1.4} strokeLinejoin="round">
        <animate attributeName="opacity" values="1;0.55;1" dur="0.9s" repeatCount="indefinite" />
      </path>
    </g>
  );
}

function PartSample({ state }: { state: State }) {
  const box = { x: 26, y: 10, width: 68, height: 40, rx: 4, fill: v("surface") };
  const glow = state === "전류 흐름" || state === "완성";
  const bulb = <PartImg id={glow ? "lamp-on" : "lamp"} cx={60} cy={30} size={44} />;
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
      return bulb;
    case "완성":
      return (
        <>
          {bulb}
          <Mark x={84} y={12} kind="ok" />
        </>
      );
  }
}

/* ── 바로 보이는 피드백 ── */

const TONE_STRIP: Record<Level, string> = { ok: "border-ok bg-ok-soft", warn: "border-warn bg-warn-soft", danger: "border-danger bg-danger-soft", info: "border-primary bg-primary-soft" };
const TONE_INK: Record<Level, string> = { ok: "text-ok-ink", warn: "text-warn-ink", danger: "text-danger-ink", info: "text-primary" };

function StatusStrip({ tone, title, hint, action, pulse, onCause, causeOn }: { tone: Level; title: string; hint: string; action?: React.ReactNode; pulse?: number; onCause?: () => void; causeOn?: boolean }) {
  return (
    <div key={pulse} className={`flex items-center gap-3 border-l-4 px-4 py-2.5 ${TONE_STRIP[tone]} ${pulse ? "v-strip-in" : ""}`}>
      <span className={tone === "danger" || tone === "warn" ? "v-nudge" : ""}>
        <ToneIcon tone={tone} />
      </span>
      {onCause ? (
        <button onClick={onCause} aria-pressed={causeOn} className={`min-w-0 flex-1 text-left text-body font-semibold ${TONE_INK[tone]}`} title="누르면 문제 구간만 보여요">
          <span className="underline decoration-dotted decoration-2 underline-offset-4">{title}</span> <span className="font-normal text-ink-2">{hint}</span>
          <span className={`ml-2 inline-flex rounded-sm border px-1.5 text-caption font-semibold ${causeOn ? "border-primary bg-primary text-white" : "border-line-strong bg-surface text-ink-2"}`}>
            {causeOn ? "전체 보기" : "원인 보기"}
          </span>
        </button>
      ) : (
        <p className={`min-w-0 flex-1 text-body font-semibold ${TONE_INK[tone]}`}>
          {title} <span className="font-normal text-ink-2">{hint}</span>
        </p>
      )}
      {action}
    </div>
  );
}

function Feedback() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="flex flex-col gap-2">
        <Label>회로판 위쪽 상태 줄 (늘 한 줄, 누르지 않아도 됨)</Label>
        <StatusStrip tone="ok" title="완성! 불이 켜졌어요." hint="전기가 한 바퀴를 돌고 있어요." />
        <StatusStrip tone="warn" title="길이 한 군데 끊겼어요." hint="주황 점선이 비어 있는 곳이에요." />
        <StatusStrip tone="danger" title="합선이에요! 건전지가 뜨거워져요." hint="빨간 전선을 빼 주세요." />
        <StatusStrip tone="info" title="스위치가 꺼져 있어요." hint="켜면 전기가 지나가요." />
      </div>
      <div>
        <Label>문제 난 곳 옆 꼬리표 (고치면 저절로 사라짐)</Label>
        <div className="blueprint relative mt-2 overflow-hidden rounded-md border border-line-strong">
          <div className="flex items-center gap-1.5 border-b border-warn bg-warn-soft/90 px-3 py-1.5 text-caption font-semibold text-warn-ink"><ToneIcon tone="warn" size={14} /> 길이 한 군데 끊겼어요.</div>
          <svg viewBox="0 0 520 200" className="h-auto w-full">
            <path d="M120 150 V60 H220" fill="none" stroke={v("wire")} strokeWidth={3} strokeLinejoin="round" />
            <path d="M300 60 H380 V96" fill="none" stroke={v("warn")} strokeWidth={3} strokeDasharray="6 5" strokeLinecap="round" />
            <path d="M380 140 V170 H120 V165" fill="none" stroke={v("wire")} strokeWidth={3} strokeLinejoin="round" />
            <PartImg id="battery_3v" cx={120} cy={148} size={70} />
            <PartImg id="slideSwitch" cx={260} cy={60} size={56} />
            <PartImg id="lamp" cx={380} cy={118} size={56} />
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
            <text x={260} y={98} textAnchor="middle" fontSize="12" fill={v("ink-2")}>
              스위치
            </text>
          </svg>
        </div>
        <p className="mt-2 text-caption text-ink-3">
          전선이 다 이어지면 꼬리표가 사라지고, 전선 위로 노란 번개가 달리기 시작합니다.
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
          <button className={btn.primary}>실행하기</button>
          <button className={btn.secondary}>되돌리기</button>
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
          <Readout name="미는 힘" unitName="전압" value="3.0" unit="V" tip="건전지가 전기를 얼마나 세게 미는지" />
          <Readout name="흐르는 양" unitName="전류" value="300" unit="mA" tip="1초에 전기가 얼마나 많이 지나가는지" active />
          <Readout name="막는 정도" unitName="저항" value="10" unit="Ω" tip="전기가 지나가기 힘든 정도" />
          <Readout name="쓰는 힘" unitName="전력" value="0.90" unit="W" tip="부품이 전기를 얼마나 쓰는지" />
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
              what="합선이에요"
              why="건전지의 + 와 − 가 부품 없이 전선으로 바로 이어졌어요. 전기가 한꺼번에 몰려서 건전지가 뜨거워져요."
              todo="빨간 전선 빼기"
            />
            <Diagnostic
              tone="warn"
              what="길이 한 군데 끊겼어요"
              why="전기는 + 에서 나와 한 바퀴 돌아 − 로 돌아와야 흘러요. 스위치와 꼬마전구 사이가 비어 있어요."
              todo="빈 곳 이어 보기"
            />
            <Diagnostic
              tone="ok"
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

function Readout({ name, unitName, value, unit, tip, active, tone }: { name: string; unitName: string; value: string; unit: string; tip: string; active?: boolean; tone?: Level }) {
  const valueInk = tone === "danger" ? "text-danger-ink" : tone === "warn" ? "text-warn-ink" : "text-ink";
  return (
    <div className={`relative bg-surface px-3 py-3 ${active ? "bg-primary-soft/50" : ""}`}>
      {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-primary" />}
      <p className="flex items-baseline gap-1 text-caption">
        <span className="font-semibold text-ink-2">{name}</span>
        <span className="text-ink-3">{unitName}</span>
        {tone && tone !== "ok" && tone !== "info" && (
          <span className="ml-auto">
            <ToneIcon tone={tone} size={14} />
          </span>
        )}
      </p>
      <p className={`num mt-1.5 text-[26px] font-semibold leading-none tracking-tight tabular-nums ${valueInk}`}>
        {value}
        <span className="ml-1 text-body font-medium text-ink-3">{unit}</span>
      </p>
      <p className="mt-1.5 text-caption leading-4 text-ink-3">{tip}</p>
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

function Diagnostic({ tone, what, why, todo, onTodo }: { tone: Level; what: string; why: string; todo: string; onTodo?: () => void }) {
  const border = { danger: "border-danger", warn: "border-warn", ok: "border-ok", info: "border-primary" }[tone];
  const head = { danger: "bg-danger-soft text-danger-ink", warn: "bg-warn-soft text-warn-ink", ok: "bg-ok-soft text-ok-ink", info: "bg-primary-soft text-primary" }[tone];
  return (
    <div className={`flex flex-col overflow-hidden rounded-md border-2 bg-surface ${border}`}>
      <div className={`flex items-center gap-2 px-4 py-3 ${head}`}>
        <ToneIcon tone={tone} />
        <p className="text-lead font-bold">{what}</p>
      </div>
      <div className="flex-1 px-4 py-3">
        <p className="text-caption font-semibold text-ink-3">왜 그럴까요?</p>
        <p className="mt-1 text-body text-ink-2">{why}</p>
      </div>
      <div className="border-t border-line px-4 py-3">
        <p className="mb-2 text-caption font-semibold text-ink-3">이렇게 해 보세요</p>
        <button onClick={onTodo} className={`${btn.primary} v-press w-full`}>
          {todo}
        </button>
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

const LIBRARY: { group: string; items: [string, string, string][] }[] = [
  {
    group: "전원",
    items: [
      ["battery_9v", "건전지 9V", "전기를 밀어 보내요"],
      ["battery_3v", "건전지 묶음", "AA 두 개를 이어 3V"],
    ],
  },
  {
    group: "누르고 켜기",
    items: [
      ["slideSwitch", "밀기 스위치", "밀어서 켜고 꺼요"],
      ["toggleSwitch", "젖히기 스위치", "손잡이를 젖혀 켜요"],
      ["pushButton_tactile", "누름 버튼", "누르는 동안만 이어져요"],
      ["pushButton_22mm", "PB 누름 버튼", "제어반의 실행·정지 버튼"],
    ],
  },
  {
    group: "빛 · 소리 · 움직임",
    items: [
      ["led", "LED", "한쪽으로만 받아 빛나요"],
      ["lamp", "꼬마전구", "전기를 받으면 빛나요"],
      ["pilotLamp", "표시등", "운전·정지를 알려 줘요"],
      ["buzzer", "부저", "삐 소리를 내요"],
      ["dcMotor", "모터", "빙글빙글 돌아요"],
    ],
  },
  {
    group: "지켜 주기",
    items: [
      ["resistor", "저항", "전기가 덜 흐르게 막아요"],
      ["potentiometer", "가변 저항", "돌려서 세기를 바꿔요"],
      ["fuse", "퓨즈", "너무 많이 흐르면 끊어져요"],
      ["diode", "다이오드", "한쪽으로만 보내요"],
    ],
  },
  {
    group: "재 보기",
    items: [
      ["voltmeter", "전압계", "미는 힘을 재요"],
      ["ammeter", "전류계", "흐르는 양을 재요"],
    ],
  },
];
const LIBRARY_COUNT = LIBRARY.reduce((n, g) => n + g.items.length, 0);

/** 전기기능사 제어반의 누름 버튼 (PB1 초록 · PB2 빨강) */
function PanelButton({ code, label, color, onClick, pressed }: { code: string; label: string; color: "green" | "red"; onClick(): void; pressed: boolean }) {
  const face = color === "green" ? "#1f9d55" : "#d93636";
  return (
    <button onClick={onClick} className="v-press group flex flex-col items-center gap-1" aria-label={`${code} ${label}`}>
      <span className="relative flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#c9d1dc] bg-[#e9edf2] shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)]">
        <span
          className={`h-7 w-7 rounded-full transition ${pressed ? "translate-y-px scale-95" : "group-hover:brightness-110"}`}
          style={{ background: face, boxShadow: pressed ? "inset 0 2px 3px rgb(0 0 0 / 0.35)" : "inset 0 -3px 0 rgb(0 0 0 / 0.25)" }}
        />
      </span>
      <span className="num text-[11px] font-bold leading-none text-ink">{code}</span>
      <span className="text-[11px] leading-none text-ink-3">{label}</span>
    </button>
  );
}

/** 전기기능사 제어반의 표시등 (RL 운전 · GL 정지) */
function PilotLamp({ code, label, color, on }: { code: string; label: string; color: "red" | "green" | "yellow"; on: boolean }) {
  const lit = color === "red" ? "#ff4d4d" : color === "yellow" ? "#ffd23f" : "#2ecc71";
  const dim = color === "red" ? "#7a3434" : color === "yellow" ? "#7a6a2a" : "#2f6b48";
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#c9d1dc] bg-[#2b3a55]">
        <span
          className="h-7 w-7 rounded-full transition"
          style={{ background: on ? lit : dim, boxShadow: on ? `0 0 14px ${lit}, inset 0 -2px 3px rgb(0 0 0 / 0.2)` : "inset 0 2px 3px rgb(0 0 0 / 0.4)" }}
        />
      </span>
      <span className="num text-[11px] font-bold leading-none text-ink">{code}</span>
      <span className="text-[11px] leading-none text-ink-3">{label}</span>
    </div>
  );
}

/* ── 실험 상태: 계산 + 소리 + 반응 ── */

const SOUND_OF: Record<Level, keyof typeof sfx> = { danger: "danger", warn: "warn", ok: "ok", info: "off" };

function useCircuitLab(initial: Setup) {
  const [lab, setLab] = useState(() => ({ ...step(initial), pulse: 0 }));
  const update = (patch: Partial<Setup>, cue?: keyof typeof sfx) => {
    const next = step({ ...lab.setup, ...patch });
    const before = lab.issues[0];
    const top = next.issues[0];
    if (cue) sfx[cue]();
    const changed = before.code !== top.code;
    if (changed) setTimeout(() => sfx[SOUND_OF[top.level]](), cue ? 110 : 0);
    setLab({ ...next, pulse: changed && (top.level === "danger" || top.level === "warn") ? lab.pulse + 1 : lab.pulse });
  };
  const replace = (setup: Setup) => {
    const next = step(setup);
    sfx[SOUND_OF[next.issues[0].level]]();
    setLab({ ...next, pulse: lab.pulse + 1 });
  };
  return { ...lab, update, replace };
}

const biggerOhm = (r: Ohms, steps = 1): Ohms => {
  const i = OHM_OPTIONS.indexOf(r);
  return OHM_OPTIONS[Math.min(OHM_OPTIONS.length - 1, Math.max(i, 0) + steps)];
};

/** 진단의 '이렇게 해 보세요'를 바로 실행 */
function fixFor(issue: Issue, s: Setup): Partial<Setup> | null {
  switch (issue.code) {
    case "short":
      return { short: false };
    case "burned":
      return { burned: false };
    case "led-reverse":
    case "led-reverse-high":
      return { reversed: false };
    case "led-bright":
      return { resistor: biggerOhm(s.resistor) };
    case "lamp-bright":
    case "lamp-burn":
      return { volts: 3 };
    case "res-burn":
    case "res-hot":
      return { resistor: biggerOhm(s.resistor, 2) };
    case "too-weak":
      return { volts: 9 };
    case "stopped":
      return { power: true };
    case "switch-off":
      return { switchOn: true };
    case "dim":
      return { resistor: OHM_OPTIONS[Math.max(1, OHM_OPTIONS.indexOf(s.resistor) - 1)] };
    default:
      return null;
  }
}

const TAG_TEXT: Record<string, string> = {
  short: "합선!",
  burned: "탔어요",
  "led-reverse": "거꾸로예요",
  "led-reverse-high": "거꾸로 · 위험",
  "led-bright": "너무 밝아요",
  "lamp-bright": "너무 밝아요",
  "res-burn": "타려고 해요",
  "res-hot": "뜨거워요",
  "too-weak": "힘이 모자라요",
};

/** 회로판 위 꼬리표: 문제 난 부품 바로 옆 */
function ProblemTag({ x, y, tone, text, pulse }: { x: number; y: number; tone: "warn" | "danger"; text: string; pulse: number }) {
  const w = 18 + text.length * 12.5;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g key={pulse} className="v-nudge">
        <path d="M0 12 L10 5 V19 Z" fill={v(tone)} />
        <rect x={10} y={-2} width={w} height={28} rx={4} fill="#fff" stroke={v(tone)} strokeWidth={2} />
        <text x={10 + w / 2} y={17} textAnchor="middle" fontSize="13" fontWeight={700} fill={v(`${tone}-ink`)}>
          {text}
        </text>
      </g>
    </g>
  );
}

function Seg<T extends string | number>({ label, value, options, onChange, render }: { label: string; value: T; options: readonly T[]; onChange(v: T): void; render?: (v: T) => React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-caption font-semibold text-ink-3">{label}</span>
      <div className="inline-flex overflow-hidden rounded-sm border border-line-strong bg-surface">
        {options.map((o) => (
          <button
            key={String(o)}
            onClick={() => onChange(o)}
            className={`v-press h-8 border-l border-line px-2.5 text-caption font-semibold first:border-l-0 ${o === value ? "bg-primary text-white" : "text-ink-2 hover:bg-primary-soft"}`}
          >
            {render ? render(o) : String(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

const PRESET_EVENT = "voltaic:preset";

function Board() {
  const lab = useCircuitLab(DEFAULT_SETUP);
  const { setup: s, result: r, issues, pulse, update } = lab;
  const [query, setQuery] = useState("");
  const [wireMode, setWireMode] = useState<"kec" | "state">("kec");
  const [focus, setFocus] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const replaceRef = useRef(lab.replace);
  replaceRef.current = lab.replace;
  useEffect(() => {
    const onPreset = (e: Event) => {
      replaceRef.current((e as CustomEvent<Setup>).detail);
      rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener(PRESET_EVENT, onPreset);
    return () => window.removeEventListener(PRESET_EVENT, onPreset);
  }, []);

  const top = issues[0];
  const fix = fixFor(top, s);
  const lamp = s.load === "lamp";
  const loadFlowing = r.iLoad > 1e-4;
  const danger = top.level === "danger";
  const flow = flowSpeed(r.iLoad);
  const shortFlow = flowSpeed(r.iShort);
  const resHot = r.pResistor > 0.25;
  // 부하 단자 자리 (LED는 아래 두 다리, 꼬마전구는 바닥 양옆)
  const [la, lc] = lamp ? [[548, 242], [614, 242]] : [[576, 236], [586, 232]];
  const resPart = s.resistor ? "M356 100 H446 M534 100" : "M356 100";
  void resPart;
  // 전선 구간: A 건전지+→스위치, B 스위치→저항, C 저항→부하, D 부하→건전지−
  const segs = {
    A: "M204 296 H270 V100 H318",
    B: s.resistor ? "M356 100 H446" : "M356 100 H534",
    C: `M534 100 H${la[0]} V${la[1]}`,
    D: `M${lc[0]} ${lc[1]} V340 H110 V296 H156`,
  } as const;
  const roles: Record<keyof typeof segs, WireType> = { A: "DC_PLUS", B: "DC_PLUS", C: "DC_PLUS", D: "DC_MINUS" };
  const ALL = ["A", "B", "C", "D", "battery", "switch", "resistor", "load", "short"];
  const HL: Record<string, string[]> = {
    short: ["short", "battery"],
    load: ["load", "C", "D"],
    resistor: ["resistor", "B", "C"],
    battery: ["battery", "A", "D"],
    switch: ["switch", "A", "B"],
    power: ALL,
  };
  const problem = top.level === "danger" || top.level === "warn";
  const hl = new Set(problem ? HL[top.target] : []);
  const focusOn = focus && problem;
  const op = (k: string) => (focusOn && !hl.has(k) ? 0.18 : 1);
  const FAULT = VOLTAIC_WIRE_ENGINE_V4.colors.FAULT;
  const flowPath = `M204 296 H270 V100 H${la[0]} V${la[1]} H${lc[0]} V340 H110 V296 H156`;
  const wireColor = loadFlowing ? (danger ? v("danger") : v("wire-done")) : v("wire");
  const tagAt: Record<string, [number, number]> = { battery: [232, 236], short: [214, 214], switch: [376, 72], resistor: [540, 66], load: [lamp ? 640 : 634, 112] };
  const showTag = (top.level === "danger" || top.level === "warn") && TAG_TEXT[top.code] && tagAt[top.target];
  const fixLabel = top.todo;
  /** 부품·조건을 바꾸면 실제처럼 전원부터 꺼진다. PB1을 눌러야 다시 흐른다. */
  const change = (patch: Partial<Setup>) => update({ ...patch, power: false }, s.power ? "off" : "click");

  return (
    <div ref={rootRef} className="grid scroll-mt-6 gap-4 lg:grid-cols-[260px_1fr]">
      {/* 부품 목록 */}
      <aside className="flex flex-col rounded-md border border-line bg-surface">
        <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
          <span className="text-body font-bold">부품</span>
          <span className="num text-caption text-ink-3">{LIBRARY_COUNT}개</span>
        </div>
        <div className="p-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="부품 이름 찾기"
            className="h-9 w-full rounded-sm border border-line-strong bg-surface-sunken px-3 text-body outline-none placeholder:text-ink-disabled focus:border-primary"
          />
        </div>
        <div className="flex max-h-[640px] flex-col gap-3 overflow-y-auto px-3 pb-3">
          {LIBRARY.map((g) => {
            const items = g.items.filter(([, n]) => n.includes(query.trim()));
            if (!items.length) return null;
            return (
              <div key={g.group}>
                <p className="mb-1.5 px-1 text-caption font-semibold text-ink-3">{g.group}</p>
                <ul className="flex flex-col gap-1">
                  {items.map(([e, n, d]) => (
                    <li key={n}>
                      <button className="flex w-full items-center gap-2.5 rounded-sm border border-transparent px-1.5 py-1.5 text-left transition hover:border-primary-hover hover:bg-primary-soft">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                          <PartIcon id={e} size={36} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-body font-semibold">{n}</span>
                          <span className="block truncate text-caption text-ink-3">{d}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </aside>

      {/* 회로 작업판 */}
      <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="text-body font-bold">회로 작업판</span>
            <span className={`rounded-sm px-2 py-0.5 text-caption font-bold ${s.power ? "bg-ok-soft text-ok-ink" : "bg-surface-sunken text-ink-3"}`}>{s.power ? "운전 중" : "정지"}</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-end gap-3 rounded-md border border-line bg-surface-sunken px-3 py-2">
              <PanelButton code="PB1" label="실행" color="green" pressed={s.power} onClick={() => update({ power: true }, s.power ? "press" : "on")} />
              <PanelButton code="PB2" label="정지" color="red" pressed={!s.power} onClick={() => update({ power: false }, s.power ? "off" : "press")} />
              <span className="mx-1 h-12 w-px bg-line-strong" />
              <PilotLamp code="RL" label="운전" color="red" on={s.power} />
              <PilotLamp code="GL" label="정지" color="green" on={!s.power} />
            </div>
            <button className={`${btn.secondary} v-press hidden sm:inline-flex`} onClick={() => lab.replace(DEFAULT_SETUP)}>
              처음 상태로
            </button>
          </div>
        </div>

        <StatusStrip
          tone={top.level}
          title={top.title}
          hint={top.why}
          pulse={pulse}
          onCause={problem ? () => setFocus((f) => !f) : undefined}
          causeOn={focusOn}
          action={
            fix && top.level !== "ok" ? (
              <button onClick={() => update(fix, "click")} className={`${top.level === "danger" ? btn.danger : btn.secondary} v-press h-8 shrink-0 px-3 text-caption`}>
                {fixLabel}
              </button>
            ) : null
          }
        />

        <div className="blueprint relative">
          <svg viewBox="0 0 760 390" className="h-auto w-full select-none">
            <defs>
              <radialGradient id="led-glow">
                <stop offset="0" stopColor={lamp ? "#ffd36b" : "#ff5a4a"} stopOpacity="0.6" />
                <stop offset="1" stopColor={lamp ? "#ffd36b" : "#ff5a4a"} stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heat-glow">
                <stop offset="0" stopColor="#ff7a1a" stopOpacity="0.75" />
                <stop offset="1" stopColor="#ff7a1a" stopOpacity="0" />
              </radialGradient>
            </defs>
            <SheetFrame w={760} h={390} cols={8} rows={4} no="VOL-001" name="손전등" />

            {(Object.keys(segs) as (keyof typeof segs)[]).map((k) => {
              const d = segs[k];
              const fault = top.level === "danger" && hl.has(k);
              const caution = top.level === "warn" && hl.has(k);
              const base = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
              return (
                <g key={k + (loadFlowing ? "on" : "off")} opacity={op(k)} style={{ transition: "opacity 0.25s" }} className={loadFlowing ? "v-power" : ""}>
                  {caution && <path d={d} {...base} stroke={v("warn")} strokeWidth={12} className="v-caution" />}
                  {wireMode === "state" ? (
                    <path d={d} {...base} stroke={wireColor} strokeWidth={loadFlowing ? 4 : 3} />
                  ) : fault ? (
                    <path d={d} {...base} stroke={FAULT} strokeWidth={5} className="v-fault" />
                  ) : (
                    wireLayersForPath(d, roles[k], "thin", 1.6).map((l, i) => (
                      <path key={i} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeDasharray={l.strokeDasharray} strokeLinecap={l.strokeLinecap} strokeLinejoin={l.strokeLinejoin} />
                    ))
                  )}
                </g>
              );
            })}
            {loadFlowing && <Bolts key={`${flow.dur.toFixed(2)}-${flow.count}`} d={flowPath} dur={flow.dur} count={flow.count} />}

            {/* 합선 전선 */}
            {s.short && (
              <>
                <circle cx={180} cy={290} r={70} fill="url(#heat-glow)" className="v-heat" />
                <path d="M204 296 C 222 214, 138 214, 156 296" fill="none" stroke={wireMode === "kec" ? FAULT : v("danger")} strokeWidth={4.5} strokeLinecap="round" className={wireMode === "kec" ? "v-fault" : ""} />
                <Bolts key={`s${shortFlow.dur.toFixed(2)}`} d="M204 296 C 222 214, 138 214, 156 296" dur={shortFlow.dur * 0.6} count={6} />
              </>
            )}

            {/* 건전지 */}
            <g key={`b${s.short ? pulse : 0}`} className={s.short ? "v-nudge" : ""} opacity={op("battery")}>
              <PartImg id="battery_9v" cx={180} cy={290} size={100} />
            </g>
            <text x={212} y={286} fontSize="15" fontWeight={700} fill={v("ink-2")} className="num">+</text>
            <text x={140} y={286} fontSize="15" fontWeight={700} fill={v("ink-2")} className="num">−</text>

            {/* 스위치: 그림을 눌러 켜고 끄기 */}
            <g role="button" aria-label={`스위치 ${s.switchOn ? "끄기" : "켜기"}`} className="cursor-pointer" opacity={op("switch")} onClick={() => update({ switchOn: !s.switchOn }, "click")}>
              <rect x={298} y={62} width={78} height={98} rx={6} fill="transparent" className="hover:fill-primary-soft/60" stroke="transparent" />
              <PartImg id="slideSwitch" cx={337} cy={100} size={72} />
              <g transform="translate(317 134)">
                <rect width={40} height={18} rx={9} fill={s.switchOn ? v("primary") : v("line-strong")} className="v-knob" />
                <circle cx={9} cy={9} r={6.5} fill="#fff" className="v-knob" style={{ transform: `translateX(${s.switchOn ? 22 : 0}px)` }} />
              </g>
            </g>

            {/* 저항: 눌러서 값 바꾸기 */}
            <g opacity={op("resistor")}>
              {resHot && <circle cx={490} cy={100} r={r.pResistor > 0.5 ? 44 : 32} fill="url(#heat-glow)" className="v-heat" />}
              {s.resistor ? (
                <PartImg id="resistor-side" cx={490} cy={100} size={100} />
              ) : (
                <>
                  <rect x={462} y={88} width={56} height={24} rx={12} fill="none" stroke={v("warn")} strokeWidth={1.5} strokeDasharray="4 3" />
                </>
              )}
            </g>

            {/* 부하: LED 또는 꼬마전구 (그림은 보기 전용, 바꾸기는 아래 실험 조건에서) */}
            {loadFlowing && <circle cx={581} cy={lamp ? 196 : 172} r={22 + 34 * Math.min(1.3, r.brightness)} fill="url(#led-glow)" opacity={Math.min(1, 0.35 + r.brightness * 0.65) * op("load")} />}
            <g opacity={op("load")}>
              <g
                key={`l${top.target === "load" ? pulse : 0}`}
                className={top.target === "load" && (top.level === "danger" || top.level === "warn") ? "v-nudge" : ""}
                style={{ filter: s.burned ? "grayscale(1) brightness(0.45)" : undefined }}
              >
                {lamp ? (
                  <PartImg id={loadFlowing && r.brightness > 0.05 ? "lamp-on" : "lamp"} cx={581} cy={214} size={96} />
                ) : (
                  <g transform={s.reversed ? "translate(1161 0) scale(-1 1)" : undefined}>
                    <PartImg id={loadFlowing && r.brightness > 0.05 ? "led-on" : "led"} cx={580} cy={201} size={110} />
                  </g>
                )}
              </g>
              {s.burned &&
                [0, 0.7, 1.4].map((d) => (
                  <circle key={d} cx={578 + d * 4} cy={lamp ? 176 : 160} r={7} fill="#7d8796" className="v-smoke" style={{ animationDelay: `${d}s` }} />
                ))}
            </g>
            {!lamp && (
              <>
                <text x={s.reversed ? 588 : 566} y={262} fontSize="12" fontWeight={700} fill={v("ink-3")} className="num" textAnchor="middle">+</text>
                <text x={s.reversed ? 566 : 594} y={262} fontSize="12" fontWeight={700} fill={v("ink-3")} className="num" textAnchor="middle">−</text>
              </>
            )}

            {loadFlowing && (
              <>
                <BoltMark x={204} y={296} size={0.9} />
                <BoltMark x={la[0]} y={la[1]} size={0.9} />
              </>
            )}

            {[
              [180, 356, `건전지 ${s.volts}V`, "middle"],
              [337, 178, "스위치", "middle"],
              [490, 152, s.resistor ? `저항 ${ohmLabel(s.resistor)}` : "저항 없음", "middle"],
              [lamp ? 632 : 612, 228, lamp ? "꼬마전구" : s.reversed ? "LED · 거꾸로" : "LED", "start"],
            ].map(([x, y, t, a]) => (
              <text key={String(a) + String(x)} x={Number(x)} y={Number(y)} textAnchor={a as "start" | "middle"} fontSize="14" fontWeight={600} fill={v("ink")}>
                {t}
              </text>
            ))}
            <g opacity={focusOn ? 0.25 : 1}>
            <Step x={270} y={200} n={1} />
            <Step x={337} y={50} n={2} />
            <Step x={490} y={50} n={3} />
            <Step x={lamp ? 648 : 624} y={lamp ? 176 : 160} n={4} />
            <Step x={380} y={340} n={5} />
            </g>

            {showTag && <ProblemTag x={tagAt[top.target][0]} y={tagAt[top.target][1]} tone={top.level as "warn" | "danger"} text={TAG_TEXT[top.code]} pulse={pulse} />}
          </svg>
          <p className="pointer-events-none absolute bottom-[7%] left-[4%] hidden rounded-sm bg-surface/90 px-2 py-1 text-caption text-ink-3 md:block">
            스위치 손잡이를 눌러 켜고 꺼 보세요
          </p>
        </div>

        {/* 실험 조건 */}
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3 border-t border-line bg-surface-sunken px-4 py-3">
          <Seg label="건전지" value={s.volts} options={VOLT_OPTIONS.map((o) => o.v)} onChange={(x) => change({ volts: x })} render={(x) => `${x}V`} />
          <Seg label="저항" value={s.resistor} options={OHM_OPTIONS} onChange={(x) => change({ resistor: x })} render={ohmLabel} />
          <Seg label="빛 내는 부품" value={s.load} options={["led", "lamp"] as const} onChange={(x) => change({ load: x, burned: false, reversed: false })} render={(x) => (x === "led" ? "LED" : "꼬마전구")} />
          {!lamp && <Seg label="LED 방향" value={s.reversed ? "rev" : "fwd"} options={["fwd", "rev"] as const} onChange={(x) => change({ reversed: x === "rev" })} render={(x) => (x === "fwd" ? "바르게" : "거꾸로")} />}
          <Seg label="합선 전선" value={s.short ? "on" : "off"} options={["off", "on"] as const} onChange={(x) => change({ short: x === "on" })} render={(x) => (x === "off" ? "없음" : "있음")} />
          <Seg label="전선 색" value={wireMode} options={["kec", "state"] as const} onChange={(x) => { sfx.click(); setWireMode(x); }} render={(x) => (x === "kec" ? "KEC 규격" : "이전 방식")} />
          {s.burned && (
            <button onClick={() => change({ burned: false })} className={`${btn.secondary} v-press h-8 px-3 text-caption`}>
              새 {lamp ? "꼬마전구" : "LED"}로 바꾸기
            </button>
          )}
        </div>

        {/* 측정값: 자리와 단위를 맞춘 숫자 칸 */}
        <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
          <Readout name="미는 힘" unitName="전압" value={r.vTerminal.toFixed(2)} unit="V" tip="건전지가 지금 미는 세기" />
          <Readout
            name="흐르는 양"
            unitName="전류"
            value={(s.short ? r.current : r.iLoad) >= 1 ? (s.short ? r.current : r.iLoad).toFixed(2) : ((s.short ? r.current : r.iLoad) * 1000).toFixed(1)}
            unit={(s.short ? r.current : r.iLoad) >= 1 ? "A" : "mA"}
            tip={s.short ? "합선 때문에 건전지에서 쏟아지는 양" : `${lamp ? "꼬마전구" : "LED"}에 흐르는 양 · 알맞은 양 ${lamp ? "300" : "20"}mA`}
            active
            tone={s.short || r.iLoad > 0.05 ? "danger" : r.iLoad > (lamp ? 0.33 : 0.03) ? "warn" : undefined}
          />
          <Readout name="밝기" unitName="빛" value={String(Math.round(r.brightness * 100))} unit="%" tip="알맞게 켜졌을 때가 100%" tone={r.brightness > 1.2 ? "warn" : undefined} />
          <Readout name="저항 열" unitName="전력" value={r.pResistor.toFixed(2)} unit="W" tip="저항이 견디는 건 0.25W까지" tone={r.pResistor > 0.5 ? "danger" : r.pResistor > 0.25 ? "warn" : undefined} />
        </div>
      </div>
    </div>
  );
}

/* ── 08·2 자유 회로도: 직접 놓고 잇는 편집기 ── */

const FREE_PALETTE: { type: FType; img: string; desc: string }[] = [
  { type: "battery", img: "battery_9v", desc: "9V · 왼쪽이 −, 오른쪽이 +" },
  { type: "switch", img: "slideSwitch", desc: "손잡이를 눌러 켜고 꺼요" },
  { type: "resistor", img: "resistor", desc: "전기가 덜 흐르게 막아요" },
  { type: "led", img: "led", desc: "왼쪽이 +(긴 다리)" },
  { type: "lamp", img: "lamp", desc: "3V 0.3A" },
];

const imgOf = (p: FPart, lit: boolean) =>
  p.type === "battery" ? "battery_9v" : p.type === "switch" ? "slideSwitch" : p.type === "resistor" ? "resistor-side" : p.type === "led" ? (lit ? "led-on" : "led") : lit ? "lamp-on" : "lamp";

type Drag =
  | { kind: "part"; id: string; dx: number; dy: number; moved: boolean }
  | { kind: "wire"; from: { p: string; t: Term }; trail: { x: number; y: number }[]; snap: { p: string; t: Term; ok: boolean } | null }
  | null;

function FreeBoard() {
  const [lab, setLab] = useState(() => ({ ...runFree(SAMPLE, true), power: true, pulse: 0 }));
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag>(null);
  const [focus, setFocus] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const seq = useRef(10);
  const c = lab.circuit;

  /** 회로나 전원이 바뀔 때마다 다시 계산. 부품을 바꾸면 전원은 먼저 꺼진다. */
  const commit = (next: FCircuit, power: boolean, cue?: keyof typeof sfx) => {
    const res = runFree(next, power);
    const before = lab.issues[0];
    const top = res.issues[0];
    if (cue) sfx[cue]();
    const changed = before.code !== top.code;
    if (changed) setTimeout(() => sfx[SOUND_OF[top.level]](), cue ? 110 : 0);
    setLab({ ...res, power, pulse: changed && (top.level === "danger" || top.level === "warn") ? lab.pulse + 1 : lab.pulse });
  };
  const edit = (next: FCircuit) => commit(next, false, lab.power ? "off" : "click");

  const toSvg = (e: React.PointerEvent) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    const p = m ? pt.matrixTransform(m.inverse()) : pt;
    return { x: p.x, y: p.y };
  };

  const nearestTerm = (x: number, y: number, from: { p: string; t: Term }) => {
    let best: { p: string; t: Term; d: number } | null = null;
    for (const p of c.parts)
      for (const t of ["a", "b"] as Term[]) {
        const tp = termPos(p, t);
        const d = Math.hypot(tp.x - x, tp.y - y);
        if (d < 22 && (!best || d < best.d)) best = { p: p.id, t, d };
      }
    if (!best) return null;
    const same = best.p === from.p && best.t === from.t;
    const dup = c.wires.some((w) => (w.a.p === from.p && w.a.t === from.t && w.b.p === best!.p && w.b.t === best!.t) || (w.b.p === from.p && w.b.t === from.t && w.a.p === best!.p && w.a.t === best!.t));
    return { p: best.p, t: best.t, ok: !same && !dup };
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const pt = toSvg(e);
    if (drag.kind === "part") {
      setLab((l) => ({ ...l, circuit: { ...l.circuit, parts: l.circuit.parts.map((p) => (p.id === drag.id ? { ...p, x: Math.round((pt.x - drag.dx) / GRID) * GRID, y: Math.round((pt.y - drag.dy) / GRID) * GRID } : p)) } }));
      if (!drag.moved) setDrag({ ...drag, moved: true });
    } else {
      const last = drag.trail[drag.trail.length - 1];
      const trail = Math.hypot(last.x - pt.x, last.y - pt.y) > 6 ? [...drag.trail, pt].slice(-60) : drag.trail;
      setDrag({ ...drag, trail, snap: nearestTerm(pt.x, pt.y, drag.from) });
    }
  };

  const onUp = () => {
    if (!drag) return;
    if (drag.kind === "part" && drag.moved) edit(lab.circuit);
    if (drag.kind === "wire" && drag.snap?.ok) {
      const id = `w${seq.current++}`;
      edit({ ...c, wires: [...c.wires, { id, a: drag.from, b: { p: drag.snap.p, t: drag.snap.t }, routed: true }] });
    } else if (drag.kind === "wire" && drag.snap && !drag.snap.ok) sfx.warn();
    setDrag(null);
  };

  const addPart = (type: FType) => {
    const id = `${type[0].toUpperCase()}${seq.current++}`;
    const spots = [[380, 300], [520, 300], [240, 320], [380, 200], [660, 340]];
    const free = spots.find(([x, y]) => !c.parts.some((p) => Math.abs(p.x - x) < 60 && Math.abs(p.y - y) < 60)) ?? [380, 300];
    edit({ ...c, parts: [...c.parts, { id, type, x: free[0], y: free[1], rot: 0, ohms: type === "resistor" ? 470 : undefined, on: type === "switch" ? true : undefined }] });
    setSel(id);
  };
  const remove = () => {
    if (!sel) return;
    edit({ parts: c.parts.filter((p) => p.id !== sel), wires: c.wires.filter((w) => w.id !== sel && w.a.p !== sel && w.b.p !== sel) });
    setSel(null);
  };
  const rotate = () => sel && edit({ ...c, parts: c.parts.map((p) => (p.id === sel ? { ...p, rot: (p.rot + 90) % 360 } : p)) });
  const setOhms = (ohms: Ohms) => sel && edit({ ...c, parts: c.parts.map((p) => (p.id === sel ? { ...p, ohms: ohms || 22 } : p)) });
  const renew = () => sel && edit({ ...c, parts: c.parts.map((p) => (p.id === sel ? { ...p, burned: false } : p)) });
  const tidy = () => {
    sfx.click();
    commit(cleanLayout(c), lab.power);
  };
  const toggleSwitch = (id: string) => commit({ ...c, parts: c.parts.map((p) => (p.id === id ? { ...p, on: !p.on } : p)) }, lab.power, "click");

  const r = lab.result;
  const issues = lab.issues;
  const top = issues[0];
  const problem = top.level === "danger" || top.level === "warn";
  const hl = new Set(top.ids);
  const focusOn = focus && problem && hl.size > 0;
  const op = (id: string) => (focusOn && !hl.has(id) ? 0.18 : 1);
  const paths = wirePaths(c);
  const open = unconnected(c);
  const selPart = c.parts.find((p) => p.id === sel);
  const termWireCount = (pid: string, t: Term) => c.wires.filter((w) => (w.a.p === pid && w.a.t === t) || (w.b.p === pid && w.b.t === t)).length;
  const FAULT = VOLTAIC_WIRE_ENGINE_V4.colors.FAULT;
  // 전선 역할: 건전지 + 에서 시작해 부하 앞까지는 직류 +(적색), 나머지는 직류 −(흑색)
  const plusSide = (() => {
    const set = new Set<string>();
    const batt = c.parts.find((p) => p.type === "battery");
    if (!batt) return set;
    const frontier = [termKey(batt.id, "b")];
    const seen = new Set(frontier);
    while (frontier.length) {
      const k = frontier.pop()!;
      for (const w of c.wires) {
        const ka = termKey(w.a.p, w.a.t);
        const kb = termKey(w.b.p, w.b.t);
        if (ka !== k && kb !== k) continue;
        set.add(w.id);
        const other = ka === k ? kb : ka;
        const [pid] = other.split(".");
        const part = c.parts.find((p) => p.id === pid)!;
        if (part.type === "battery") continue; // 건전지 단자에서 멈춤 (− 쪽까지 + 로 칠하지 않게)
        const pass = part.type === "switch" || part.type === "resistor";
        const nexts = [other, ...(pass ? [termKey(pid, other.endsWith(".a") ? "b" : "a")] : [])];
        for (const n of nexts) {
          if (seen.has(n)) continue;
          seen.add(n);
          frontier.push(n);
        }
      }
    }
    return set;
  })();

  return (
    <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
      <aside className="flex flex-col rounded-md border border-line bg-surface">
        <div className="border-b border-line px-4 py-3">
          <span className="text-body font-bold">부품 놓기</span>
          <p className="text-caption text-ink-3">눌러서 놓고, 끌어서 옮겨요</p>
        </div>
        <ul className="flex flex-col gap-1 p-2">
          {FREE_PALETTE.map((f) => (
            <li key={f.type}>
              <button onClick={() => addPart(f.type)} className="v-press flex w-full items-center gap-2.5 rounded-sm border border-transparent px-1.5 py-1.5 text-left hover:border-primary-hover hover:bg-primary-soft">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                  <PartIcon id={f.img} size={36} />
                </span>
                <span className="min-w-0">
                  <span className="block text-body font-semibold">{FDEF[f.type].name}</span>
                  <span className="block truncate text-caption text-ink-3">{f.desc}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-auto border-t border-line p-3 text-caption text-ink-3">
          <p className="font-semibold text-ink-2">잇는 법</p>
          <p className="mt-1">단자 동그라미에서 끌어 다른 단자에 놓으면 이어져요. 가까우면 착 붙고, 이을 수 있으면 초록 고리, 안 되면 빨강 고리예요.</p>
        </div>
      </aside>

      <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="text-body font-bold">자유 회로도</span>
            <span className={`rounded-sm px-2 py-0.5 text-caption font-bold ${lab.power ? "bg-ok-soft text-ok-ink" : "bg-surface-sunken text-ink-3"}`}>{lab.power ? "운전 중" : "정지"}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-end gap-3 rounded-md border border-line bg-surface-sunken px-3 py-2">
              <PanelButton code="PB1" label="실행" color="green" pressed={lab.power} onClick={() => commit(c, true, lab.power ? "press" : "on")} />
              <PanelButton code="PB2" label="정지" color="red" pressed={!lab.power} onClick={() => commit(c, false, lab.power ? "off" : "press")} />
              <span className="mx-1 h-12 w-px bg-line-strong" />
              <PilotLamp code="RL" label="운전" color="red" on={lab.power} />
              <PilotLamp code="GL" label="정지" color="green" on={!lab.power} />
            </div>
            <div className="flex flex-col gap-1">
              <button onClick={tidy} className={`${btn.primary} v-press h-9`}>
                깔끔하게 정리
              </button>
              <button onClick={() => (setSel(null), commit(SAMPLE, true, "press"))} className={`${btn.ghost} h-8 text-caption`}>
                샘플 회로로
              </button>
            </div>
          </div>
        </div>

        <StatusStrip
          tone={top.level}
          title={top.title}
          hint={top.why}
          pulse={lab.pulse}
          onCause={problem && hl.size ? () => setFocus((f) => !f) : undefined}
          causeOn={focusOn}
        />

        <div className="blueprint relative touch-none">
          <svg
            ref={svgRef}
            viewBox="0 0 760 420"
            className="h-auto w-full select-none"
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerLeave={onUp}
            onPointerDown={(e) => e.target === svgRef.current && setSel(null)}
          >
            <defs>
              <marker id="trail-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 Z" fill={v("primary")} />
              </marker>
              <radialGradient id="free-glow">
                <stop offset="0" stopColor="#ff5a4a" stopOpacity="0.55" />
                <stop offset="1" stopColor="#ff5a4a" stopOpacity="0" />
              </radialGradient>
            </defs>
            <SheetFrame w={760} h={420} cols={8} rows={4} no="VOL-002" name="자유 회로" />

            {/* 전선: 늘 90° 직각. 오류는 형광핑크 */}
            {c.wires.map((w) => {
              const d = paths[w.id];
              const I = r.wireI[w.id] ?? 0;
              const fault = top.level === "danger" && hl.has(w.id);
              const caution = top.level === "warn" && hl.has(w.id);
              const layers = wireLayersForPath(d, plusSide.has(w.id) ? "DC_PLUS" : "DC_MINUS", "thin", 1.6);
              const pts = wirePoints(c, w);
              const flowD = (I >= 0 ? pts : [...pts].reverse()).map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
              const f = flowSpeed(Math.abs(I));
              return (
                <g key={w.id} opacity={op(w.id)} style={{ transition: "opacity 0.25s" }} onPointerDown={(e) => (e.stopPropagation(), setSel(w.id))} className="cursor-pointer">
                  <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                  {caution && <path d={d} fill="none" stroke={v("warn")} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" className="v-caution" />}
                  {sel === w.id && <path d={d} fill="none" stroke={v("primary")} strokeWidth={9} strokeOpacity={0.35} strokeLinejoin="round" strokeLinecap="round" />}
                  {fault ? (
                    <path d={d} fill="none" stroke={FAULT} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" className="v-fault" />
                  ) : (
                    layers.map((l, i) => <path key={i} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeLinejoin="round" strokeLinecap="round" />)
                  )}
                  {lab.power && Math.abs(I) > 1e-4 && <Bolts key={`${f.dur.toFixed(2)}${I >= 0}`} d={flowD} dur={f.dur * 0.6} count={Math.max(2, Math.round(f.count / 3))} />}
                </g>
              );
            })}

            {/* 부품 */}
            {c.parts.map((p) => {
              const lit = lab.power && (r.brightness[p.id] ?? 0) > 0.05;
              const vertical = p.rot % 180 !== 0;
              const bad = problem && hl.has(p.id);
              return (
                <g key={p.id} opacity={op(p.id)} style={{ transition: "opacity 0.25s" }}>
                  {lit && <circle cx={p.x} cy={p.y - 6} r={20 + 26 * Math.min(1.3, r.brightness[p.id])} fill="url(#free-glow)" />}
                  <g
                    className="cursor-grab"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture(e.pointerId);
                      const pt = toSvg(e);
                      setSel(p.id);
                      setDrag({ kind: "part", id: p.id, dx: pt.x - p.x, dy: pt.y - p.y, moved: false });
                    }}
                  >
                    <path d={vertical ? `M${p.x} ${p.y - LEAD} V${p.y + LEAD}` : `M${p.x - LEAD} ${p.y} H${p.x + LEAD}`} stroke={v("ink-3")} strokeWidth={2} />
                    <rect x={p.x - 34} y={p.y - 34} width={68} height={68} rx={6} fill={sel === p.id ? v("primary-soft") : "transparent"} stroke={sel === p.id ? v("primary") : "transparent"} strokeWidth={1.5} />
                    <g key={bad ? lab.pulse : 0} className={bad ? "v-nudge" : ""} style={{ filter: p.burned ? "grayscale(1) brightness(0.45)" : undefined }}>
                      <g transform={`rotate(${p.type === "led" || p.type === "lamp" ? 0 : p.rot} ${p.x} ${p.y})`}>
                        <PartImg id={imgOf(p, lit)} cx={p.x} cy={p.y} size={p.type === "battery" ? 64 : 60} />
                      </g>
                    </g>
                  </g>
                  {p.type === "switch" && (
                    <g transform={`translate(${p.x - 20} ${p.y + (vertical ? 0 : 30)}) ${vertical ? `translate(30 -9)` : ""}`} className="cursor-pointer" onPointerDown={(e) => (e.stopPropagation(), toggleSwitch(p.id))}>
                      <rect width={40} height={18} rx={9} fill={p.on ? v("primary") : v("line-strong")} className="v-knob" />
                      <circle cx={9} cy={9} r={6.5} fill="#fff" className="v-knob" style={{ transform: `translateX(${p.on ? 22 : 0}px)` }} />
                    </g>
                  )}
                  <text x={p.x} y={p.y + (vertical ? 0 : 0) - 40} textAnchor="middle" fontSize="11" fontWeight={700} fill={v("ink-2")} transform={vertical ? `translate(${48} ${40})` : undefined}>
                    {p.id} <tspan fontWeight={500} fill={v("ink-3")}>{p.type === "resistor" ? `${p.ohms}Ω` : p.burned ? "탐" : ""}</tspan>
                  </text>
                  {/* 단자 */}
                  {(["a", "b"] as Term[]).map((t) => {
                    const tp = termPos(p, t);
                    const isOpen = open.some((o) => o.p === p.id && o.t === t);
                    const snapHere = drag?.kind === "wire" && drag.snap?.p === p.id && drag.snap.t === t;
                    const label = FDEF[p.type][t];
                    return (
                      <g key={t}>
                        {isOpen && <circle cx={tp.x} cy={tp.y} r={10} fill="none" stroke={v("ink-3")} strokeWidth={1.5} strokeDasharray="3 3" />}
                        {snapHere && <circle cx={tp.x} cy={tp.y} r={12} fill="none" stroke={drag.snap!.ok ? v("ok") : v("danger")} strokeWidth={3} />}
                        <circle
                          cx={tp.x}
                          cy={tp.y}
                          r={termWireCount(p.id, t) >= 2 ? 5.5 : 6}
                          fill={termWireCount(p.id, t) >= 2 ? v("ink") : "#fff"}
                          stroke={v("ink-2")}
                          strokeWidth={2}
                          className="cursor-crosshair"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture(e.pointerId);
                            setDrag({ kind: "wire", from: { p: p.id, t }, trail: [{ x: tp.x, y: tp.y }], snap: null });
                          }}
                        />
                        {label && (
                          <text x={tp.x + (tp.dx || 0) * 2 + (tp.dy ? 12 : 0)} y={tp.y - 10} textAnchor="middle" fontSize="12" fontWeight={700} fill={v("ink-2")} className="num">
                            {label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* 잇는 중: 지나간 길을 화살표 점선으로 */}
            {drag?.kind === "wire" && drag.trail.length > 1 && (
              <polyline points={drag.trail.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={v("primary")} strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" markerEnd="url(#trail-arrow)" />
            )}
          </svg>
        </div>

        {/* 고른 것 */}
        <div className="flex min-h-[56px] flex-wrap items-center gap-3 border-t border-line bg-surface-sunken px-4 py-2.5">
          {!sel && <span className="text-caption text-ink-3">부품이나 전선을 누르면 여기서 바꿀 수 있어요. 바꾸면 전원이 먼저 꺼져요.</span>}
          {selPart && (
            <>
              <span className="flex items-center gap-2 text-body font-semibold">
                <PartIcon id={imgOf(selPart, false)} size={28} /> {selPart.id} · {FDEF[selPart.type].name}
              </span>
              {selPart.type === "resistor" && <Seg label="" value={(selPart.ohms ?? 470) as Ohms} options={OHM_OPTIONS.filter((o) => o) as Ohms[]} onChange={setOhms} render={ohmLabel} />}
              <button onClick={rotate} className={`${btn.secondary} v-press h-8 px-3 text-caption`}>
                90° 돌리기
              </button>
              {selPart.burned && (
                <button onClick={renew} className={`${btn.secondary} v-press h-8 px-3 text-caption`}>
                  새 부품으로 바꾸기
                </button>
              )}
              <button onClick={remove} className={`${btn.danger} v-press h-8 px-3 text-caption`}>
                지우기
              </button>
            </>
          )}
          {sel && !selPart && (
            <>
              <span className="text-body font-semibold">전선 {sel}</span>
              <button onClick={remove} className={`${btn.danger} v-press h-8 px-3 text-caption`}>
                전선 지우기
              </button>
            </>
          )}
        </div>

        <div className="grid grid-cols-3 gap-px border-t border-line bg-line">
          <Readout name="미는 힘" unitName="전압" value={(r.ran ? r.batteryV : 0).toFixed(2)} unit="V" tip="건전지 단자 전압" />
          <Readout
            name="흐르는 양"
            unitName="전류"
            value={Math.abs(r.batteryI) >= 1 ? Math.abs(r.batteryI).toFixed(2) : (Math.abs(r.batteryI) * 1000).toFixed(1)}
            unit={Math.abs(r.batteryI) >= 1 ? "A" : "mA"}
            tip="건전지에서 나오는 양"
            active
            tone={Math.abs(r.batteryI) > 1.5 ? "danger" : undefined}
          />
          <Readout name="밝기" unitName="빛" value={String(Math.round(Math.max(0, ...Object.values(r.brightness)) * 100))} unit="%" tip="가장 밝은 부품 기준" />
        </div>
      </div>
    </div>
  );
}

/* ── 08·3 병목 보기 (미리보기): 전압을 가장 많이 쓰는 곳을 조용히 강조 ── */

function Bottleneck() {
  const [on, setOn] = useState(true);
  const [ohms, setOhms] = useState<Ohms>(470);
  const r = simulate({ ...DEFAULT_SETUP, resistor: ohms });
  const vR = r.current * ohms;
  const vL = r.vLoad;
  const total = Math.max(0.001, vR + vL);
  const parts = [
    { id: "R1", name: "저항", v: vR, x: 430, y: 90, w: 136, h: 40 },
    { id: "LED1", name: "LED", v: vL, x: 620, y: 200, w: 70, h: 110 },
  ].sort((a, b) => b.v - a.v);
  const main = parts[0];
  const share = (x: number) => Math.round((x / total) * 100);
  const bandOf = (p: (typeof parts)[number], rank: number) => (
    <g key={p.id} className="v-strip-in">
      <rect
        x={p.x - p.w / 2}
        y={p.y - p.h / 2}
        width={p.w}
        height={p.h}
        rx={8}
        fill={v("primary")}
        fillOpacity={rank === 0 ? 0.12 : 0.05}
        stroke={v("primary")}
        strokeOpacity={rank === 0 ? 0.8 : 0.35}
        strokeWidth={rank === 0 ? 2 : 1.2}
        strokeDasharray={rank === 0 ? undefined : "4 4"}
      />
    </g>
  );
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <span className="text-body font-bold">손전등 회로</span>
          <div className="flex items-end gap-3">
            <Seg label="저항" value={ohms} options={[100, 220, 470, 1000] as Ohms[]} onChange={setOhms} render={ohmLabel} />
            <button onClick={() => (sfx.click(), setOn((o) => !o))} aria-pressed={on} className={`${on ? btn.primary : btn.secondary} v-press h-8 px-3 text-caption`}>
              병목 보기 {on ? "켜짐" : "꺼짐"}
            </button>
          </div>
        </div>
        <div className="blueprint">
          <svg viewBox="0 0 760 360" className="h-auto w-full">
            <SheetFrame w={760} h={360} cols={8} rows={4} no="VOL-003" name="병목 보기" />
            {on && parts.map((p, i) => bandOf(p, i))}
            {/* 전선 */}
            {wireLayersForPath("M150 238 V90 H260", "DC_PLUS", "thin", 1.6).map((l, i) => <path key={`a${i}`} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeLinejoin="round" />)}
            {wireLayersForPath("M340 90 H370 M490 90 H620 V160", "DC_PLUS", "thin", 1.6).map((l, i) => <path key={`b${i}`} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeLinejoin="round" />)}
            {wireLayersForPath("M620 240 V300 H150 V262", "DC_MINUS", "thin", 1.6).map((l, i) => <path key={`c${i}`} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeLinejoin="round" />)}
            <Bolts d="M150 238 V90 H620 V300 H150 V262" dur={4} count={6} />
            {/* 건전지 */}
            <g>
              <path d="M130 238 H170 M138 250 H162 M130 262 H170" stroke={v("ink")} strokeWidth={2.4} />
              <text x={110} y={256} textAnchor="end" fontSize="12" fontWeight={700} fill={v("ink-2")} className="num">
                BT1 9V
              </text>
            </g>
            {/* 스위치 */}
            <g>
              <circle cx={262} cy={90} r={4} fill={v("ink")} />
              <circle cx={338} cy={90} r={4} fill={v("ink")} />
              <path d="M262 90 L336 88" stroke={v("ink")} strokeWidth={2.4} />
              <text x={300} y={70} textAnchor="middle" fontSize="12" fontWeight={700} fill={v("ink-2")} className="num">
                SW1
              </text>
            </g>
            {/* 저항 */}
            <g>
              <rect x={370} y={78} width={120} height={24} rx={3} fill="#fff" stroke={v("ink")} strokeWidth={2.4} />
              <text x={430} y={56} textAnchor="middle" fontSize="12" fontWeight={700} fill={v("ink-2")} className="num">
                R1 {ohmLabel(ohms)}
              </text>
            </g>
            {/* LED */}
            <g>
              <path d="M604 160 H636 L620 186 Z" fill="#fff" stroke={v("ink")} strokeWidth={2.4} />
              <path d="M604 188 H636 M620 186 V240" stroke={v("ink")} strokeWidth={2.4} />
              <circle cx={620} cy={174} r={22 + 20 * Math.min(1.2, r.brightness)} fill="#ff5a4a" opacity={0.12 * Math.min(1, r.brightness + 0.2)} />
              <text x={650} y={180} fontSize="12" fontWeight={700} fill={v("ink-2")} className="num">
                LED1
              </text>
            </g>
            {/* 병목 표시: 주인공 하나에만 말풍선 */}
            {on && (
              <g className="v-strip-in">
                <rect x={main.x - 92} y={main.y + main.h / 2 + 10} width={184} height={28} rx={4} fill={v("primary")} />
                <text x={main.x} y={main.y + main.h / 2 + 29} textAnchor="middle" fontSize="12" fontWeight={700} fill="#fff">
                  여기서 <tspan className="num">{main.v.toFixed(1)}V</tspan>를 써요 · {share(main.v)}%
                </text>
              </g>
            )}
          </svg>
        </div>
        {/* 건전지 전압을 어디서 쓰는지 한 줄 막대 */}
        <div className="border-t border-line px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between text-caption">
            <span className="font-semibold text-ink-2">건전지 전압을 어디서 쓰나요</span>
            <span className="num text-ink-3">합계 {total.toFixed(2)} V</span>
          </div>
          <div className="flex h-6 overflow-hidden rounded-sm border border-line">
            {[...parts].sort((a, b) => (a.id < b.id ? 1 : -1)).map((p) => (
              <div
                key={p.id}
                className="num flex items-center justify-center text-caption font-semibold transition-all duration-300"
                style={{ width: `${share(p.v)}%`, background: on && p.id === main.id ? v("primary") : v("primary-soft"), color: on && p.id === main.id ? "#fff" : v("primary") }}
              >
                {p.id} {p.v.toFixed(1)}V
              </div>
            ))}
          </div>
        </div>
      </div>
      <aside className="flex flex-col gap-3 text-body">
        <Panel title="어떻게 보이나요">
          <ul className="flex flex-col gap-2 text-caption text-ink-2">
            <li><b className="text-ink">진한 남색 띠</b> — 전압을 가장 많이 쓰는 부품 한 곳</li>
            <li><b className="text-ink">점선 띠</b> — 두 번째로 많이 쓰는 곳</li>
            <li><b className="text-ink">말풍선 하나</b> — 주인공에만, 숫자는 V와 %로</li>
            <li><b className="text-ink">아래 막대</b> — 건전지 전압이 어디로 나뉘는지</li>
          </ul>
        </Panel>
        <Panel title="쓰는 규칙">
          <ul className="flex flex-col gap-2 text-caption text-ink-2">
            <li>버튼으로 켜고 끄는 보기 모드예요. 기본은 꺼짐.</li>
            <li>색은 네이비만 씁니다. 주황·빨강은 경고·위험 전용이라 쓰지 않아요.</li>
            <li>저항값을 바꾸면 띠와 막대가 바로 따라 움직여요.</li>
            <li>문제가 있을 때(경고·위험)는 병목보다 원인 표시가 먼저예요.</li>
          </ul>
        </Panel>
      </aside>
    </div>
  );
}

/* ── 15 전기기능사 회로도 부품: 소켓 핀 번호 · 배선 검증 · 도면 ── */

const ROLE_STYLE: Record<PinRole, { fill: string; stroke: string; name: string; text?: string }> = {
  L1: { fill: "var(--color-kec-l1)", stroke: "var(--color-kec-l1)", name: "주회로 L1 (갈색)", text: "#fff" },
  L2: { fill: "var(--color-kec-l2)", stroke: "var(--color-kec-l2)", name: "주회로 L2 (흑색)", text: "#fff" },
  L3: { fill: "var(--color-kec-l3)", stroke: "var(--color-kec-l3)", name: "주회로 L3 (회색)", text: "#0f1b2d" },
  coil: { fill: "var(--color-primary)", stroke: "var(--color-primary)", name: "코일·전원", text: "#fff" },
  com: { fill: "#fff", stroke: "var(--color-ink-2)", name: "공통(COM)" },
  no: { fill: "var(--color-ok-soft)", stroke: "var(--color-ok)", name: "a접점 (평소 열림)" },
  nc: { fill: "var(--color-warn-soft)", stroke: "var(--color-warn)", name: "b접점 (평소 닫힘)" },
  electrode: { fill: "#e0f2fe", stroke: "var(--color-kec-n)", name: "전극봉" },
  spare: { fill: "var(--color-surface-sunken)", stroke: "var(--color-line-strong)", name: "쓰지 않음" },
};

function SocketPins({ device, hover, onHover }: { device: Device; hover: number | null; onHover(n: number | null): void }) {
  const rows = SOCKET_ROWS[device.socket];
  const cols = rows[0].length;
  const gap = 56;
  const w = cols * gap + 48;
  const pinOf = (n: number) => device.pins.find((p) => p.n === n);
  return (
    <svg viewBox={`0 0 ${w} 190`} className="h-auto w-full max-w-[420px]">
      <rect x={8} y={8} width={w - 16} height={174} rx={8} fill="#2b3240" />
      <rect x={18} y={18} width={w - 36} height={154} rx={6} fill="#353d4d" />
      <text x={w / 2} y={98} textAnchor="middle" fontSize="11" fontWeight={700} fill="#9aa6b8" className="num">
        {device.socket}P · {device.code}
      </text>
      {rows.map((row, ri) =>
        row.map((n, ci) => {
          const p = pinOf(n);
          const st = ROLE_STYLE[p?.role ?? "spare"];
          const cx = 24 + gap / 2 + ci * gap;
          const cy = ri === 0 ? 52 : 140;
          const on = hover === n;
          return (
            <g key={n} onMouseEnter={() => onHover(n)} onMouseLeave={() => onHover(null)} className="cursor-pointer">
              {on && <circle cx={cx} cy={cy} r={24} fill="none" stroke="#fff" strokeWidth={2} />}
              <circle cx={cx} cy={cy} r={18} fill={st.fill} stroke={st.stroke} strokeWidth={3} />
              <text x={cx} y={cy + 5} textAnchor="middle" fontSize="15" fontWeight={700} fill={st.text ?? "#0f1b2d"} className="num">
                {n}
              </text>
            </g>
          );
        }),
      )}
    </svg>
  );
}

/* 01번 제어회로: 도면 위에서 직접 돌려 보는 회로도 */

type SeqEl = { rung: string; kind: "no" | "nc" | "pb-no" | "pb-nc" | "timed-no" | "timed-nc" | "coil" | "lamp" | "buzzer"; x: number; y: number; label: string; on: boolean; color?: "red" | "green" | "yellow" };

function SeqSymbol({ el }: { el: SeqEl }) {
  const { x, y, kind, on, label } = el;
  const ink = v("ink");
  const isContact = kind !== "coil" && kind !== "lamp" && kind !== "buzzer";
  if (isContact) {
    const nc = kind === "nc" || kind === "pb-nc" || kind === "timed-nc";
    const gap = on ? 3 : 7;
    return (
      <g>
        <rect x={x - 16} y={y - 15} width={32} height={30} fill="#fff" />
        <path d={`M${x - 16} ${y} H${x - gap} M${x + gap} ${y} H${x + 16}`} stroke={v("kec-control")} strokeWidth={3} />
        <path d={`M${x - gap} ${y - 11} V${y + 11} M${x + gap} ${y - 11} V${y + 11}`} stroke={ink} strokeWidth={2.4} />
        {on && <rect x={x - gap} y={y - 3} width={gap * 2} height={6} fill={v("ok")} />}
        {nc && <path d={`M${x - 11} ${y + 12} L${x + 11} ${y - 12}`} stroke={ink} strokeWidth={1.8} />}
        {(kind === "timed-no" || kind === "timed-nc") && <path d={`M${x - 9} ${y - 16} Q${x} ${y - 25} ${x + 9} ${y - 16}`} fill="none" stroke={ink} strokeWidth={1.6} />}
        {(kind === "pb-no" || kind === "pb-nc") && <path d={`M${x} ${y - 12} V${y - 24} M${x - 8} ${y - 24} H${x + 8}`} stroke={ink} strokeWidth={2} />}
        <text x={x} y={y + 26} textAnchor="middle" fontSize="10" fontWeight={600} fill={v("ink-2")} className="num">
          {label}
        </text>
      </g>
    );
  }
  if (kind === "coil")
    return (
      <g>
        {on && <circle cx={x} cy={y} r={24} fill={v("primary")} opacity={0.18} />}
        <circle cx={x} cy={y} r={17} fill={on ? v("primary") : "#fff"} stroke={on ? v("primary") : ink} strokeWidth={2.4} />
        <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight={700} fill={on ? "#fff" : ink} className="num">
          {label}
        </text>
      </g>
    );
  const lampFill = el.color === "red" ? "#ff4d4d" : el.color === "green" ? "#2ecc71" : "#ffd23f";
  if (kind === "lamp")
    return (
      <g>
        {on && <circle cx={x} cy={y} r={26} fill={lampFill} opacity={0.35} />}
        <circle cx={x} cy={y} r={15} fill={on ? lampFill : "#fff"} stroke={ink} strokeWidth={2.2} />
        <path d={`M${x - 10} ${y - 10} L${x + 10} ${y + 10} M${x + 10} ${y - 10} L${x - 10} ${y + 10}`} stroke={ink} strokeWidth={1.6} />
        <text x={x + 26} y={y + 4} fontSize="11" fontWeight={700} fill={ink} className="num">
          {label}
        </text>
      </g>
    );
  return (
    <g key={String(on)} className={on ? "v-nudge" : ""}>
      <path d={`M${x - 15} ${y + 9} A15 15 0 0 1 ${x + 15} ${y + 9} Z`} fill={on ? "#ffd23f" : "#fff"} stroke={ink} strokeWidth={2.2} />
      <text x={x + 26} y={y + 4} fontSize="11" fontWeight={700} fill={ink} className="num">
        {label}
      </text>
    </g>
  );
}

function ExamSequence({ s, out, focus }: { s: SeqState; out: SeqOut; focus: string[] | null }) {
  const els: SeqEl[] = [
    { rung: "r1", kind: "no", x: 120, y: 80, label: "EOCR 10-5", on: s.trip },
    { rung: "r1", kind: "coil", x: 780, y: 80, label: "FR", on: out.fr },
    { rung: "r2", kind: "timed-nc", x: 300, y: 140, label: "FR 8-5", on: !(out.fr && s.flick) },
    { rung: "r2", kind: "lamp", x: 780, y: 140, label: "YL", on: out.yl, color: "yellow" },
    { rung: "r3", kind: "timed-no", x: 300, y: 200, label: "FR 8-6", on: out.fr && s.flick },
    { rung: "r3", kind: "buzzer", x: 780, y: 200, label: "BZ", on: out.bz },
    { rung: "r4", kind: "nc", x: 120, y: 280, label: "EOCR 10-4", on: !s.trip },
    { rung: "r4", kind: "no", x: 260, y: 280, label: "SS A", on: s.mode === "A" },
    { rung: "r4", kind: "no", x: 340, y: 280, label: "FLS 4-3", on: out.ctrl && s.mode === "A" && s.waterLow },
    { rung: "r4", kind: "coil", x: 780, y: 280, label: "X", on: out.x },
    { rung: "r5", kind: "no", x: 260, y: 360, label: "SS M", on: s.mode === "M" },
    { rung: "r5", kind: "pb-nc", x: 330, y: 360, label: "PB0", on: !s.pb0 },
    { rung: "r5", kind: "pb-no", x: 420, y: 360, label: "PB1", on: s.pb1 },
    { rung: "r5", kind: "no", x: 420, y: 410, label: "T 1-3", on: out.tcoil },
    { rung: "r5", kind: "nc", x: 520, y: 360, label: "X 1-4", on: !out.x },
    { rung: "r5", kind: "coil", x: 780, y: 360, label: "T", on: out.tcoil },
    { rung: "r6", kind: "no", x: 520, y: 470, label: "X 1-3", on: out.x },
    { rung: "r6", kind: "coil", x: 780, y: 470, label: "MC1", on: out.mc1 },
    { rung: "r7", kind: "timed-no", x: 710, y: 540, label: "T 8-6", on: out.tcoil && s.tDone },
    { rung: "r7", kind: "coil", x: 780, y: 540, label: "MC2", on: out.mc2 },
    { rung: "r8", kind: "no", x: 120, y: 600, label: "MC1 4-10", on: out.mc1 },
    { rung: "r8", kind: "lamp", x: 780, y: 600, label: "RL", on: out.rl, color: "red" },
    { rung: "r9", kind: "no", x: 120, y: 655, label: "MC2 4-10", on: out.mc2 },
    { rung: "r9", kind: "lamp", x: 780, y: 655, label: "GL", on: out.gl, color: "green" },
  ];
  const lines: { rung: string; d: string }[] = [
    { rung: "r1", d: "M50 80 H850" },
    { rung: "r2", d: "M200 80 V140 H850" },
    { rung: "r3", d: "M200 140 V200 H850" },
    { rung: "r4", d: "M50 280 H850" },
    { rung: "r5", d: "M200 280 V360 H850 M380 360 V410 H460 V360" },
    { rung: "r6", d: "M200 360 V470 H628 A12 12 0 0 1 652 470 H850 M600 360 V470" },
    { rung: "r7", d: "M640 360 V540 H850" },
    { rung: "r8", d: "M50 600 H850" },
    { rung: "r9", d: "M50 655 H850" },
  ];
  const live: Record<string, string | null> = {
    r1: out.fr ? "M50 80 H850" : null,
    r2: out.yl ? "M50 80 H200 V140 H850" : null,
    r3: out.bz ? "M50 80 H200 V200 H850" : null,
    r4: out.x ? "M50 280 H850" : null,
    r5: out.tcoil ? (s.pb1 ? "M50 280 H200 V360 H850" : "M50 280 H200 V360 H380 V410 H460 V360 H850") : null,
    r6: out.mc1 ? (out.mc1Auto ? "M50 280 H200 V470 H850" : "M50 280 H200 V360 H600 V470 H850") : null,
    r7: out.mc2 ? "M50 280 H200 V360 H640 V540 H850" : null,
    r8: out.rl ? "M50 600 H850" : null,
    r9: out.gl ? "M50 655 H850" : null,
  };
  const dim = (rung: string) => (focus && !focus.includes(rung) ? 0.18 : 1);
  const c = VOLTAIC_WIRE_ENGINE_V4.colors;
  return (
    <svg viewBox="0 0 900 690" className="h-auto w-full bg-white">
      {/* 전원 모선: L1(FUSE) 갈색 · L3(FUSE) 회색 */}
      <path d="M50 40 V670" stroke={s.mccb ? c.AC_L1 : v("line-strong")} strokeWidth={5} />
      <path d="M850 40 V670" stroke={s.mccb ? c.AC_L3 : v("line-strong")} strokeWidth={5} />
      <text x={50} y={28} textAnchor="middle" fontSize="11" fontWeight={700} fill={v("ink-2")} className="num">
        L1 · FUSE
      </text>
      <text x={850} y={28} textAnchor="middle" fontSize="11" fontWeight={700} fill={v("ink-2")} className="num">
        L3 · FUSE
      </text>
      {lines.map((l) => (
        <path key={l.rung + l.d} d={l.d} fill="none" stroke={c.CONTROL_YELLOW} strokeWidth={3} strokeLinejoin="round" opacity={dim(l.rung)} style={{ transition: "opacity 0.25s" }} />
      ))}
      {/* 이음점 */}
      {[[200, 80], [200, 140], [200, 280], [200, 360], [380, 360], [460, 360], [600, 360], [640, 360], [600, 470]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4.5} fill={v("ink")} />
      ))}
      {Object.entries(live).map(([rung, d]) =>
        d ? (
          <g key={rung} opacity={dim(rung)}>
            <path d={d} fill="none" stroke={v("flow")} strokeWidth={7} strokeOpacity={0.28} strokeLinejoin="round" />
            <Bolts d={d} dur={3.2} count={7} />
          </g>
        ) : null,
      )}
      {els.map((el) => (
        <g key={el.label} opacity={dim(el.rung)} style={{ transition: "opacity 0.25s" }}>
          <SeqSymbol el={el} />
        </g>
      ))}
      <path d="M260 294 V346" stroke={v("ink-3")} strokeWidth={1.5} strokeDasharray="3 3" />
    </svg>
  );
}

function ExamParts() {
  const [devId, setDevId] = useState("EOCR");
  const [hover, setHover] = useState<number | null>(null);
  const [sheet, setSheet] = useState<"seq" | "wiring">("seq");
  const [zoom, setZoom] = useState(1);
  const [s, setS] = useState<SeqState>(SEQ_START);
  const [checks, setChecks] = useState<Set<string>>(new Set());
  const [elapsed, setElapsed] = useState(0);
  const [focus, setFocus] = useState<string[] | null>(null);
  const out = evaluate(s);
  const device = DEVICES.find((d) => d.id === devId)!;
  const wiring = validateExam(Q01);
  const usedRoles = [...new Set(device.pins.map((p) => p.role))];

  const apply = (patch: Partial<SeqState>, cue?: keyof typeof sfx) => {
    const next = settle({ ...s, ...patch });
    const a = evaluate(s);
    const b = evaluate(next);
    if (cue) sfx[cue]();
    if (!a.mc1 && b.mc1) setTimeout(() => sfx.on(), 90);
    if (a.mc1 && !b.mc1) setTimeout(() => sfx.off(), 90);
    setChecks(observed(s, next, checks));
    setS(next);
  };

  // 타이머 T: 코일이 붙어 있는 동안 3초를 세고, 다 되면 8-6이 닫힘
  useEffect(() => {
    if (!out.tcoil || s.tDone) return;
    const start = Date.now();
    const id = setInterval(() => {
      const e = (Date.now() - start) / 1000;
      setElapsed(Math.min(3, e));
      if (e >= 3) {
        clearInterval(id);
        setS((p) => ({ ...p, tDone: true }));
        setChecks((c) => new Set(c).add("seq"));
        sfx.on();
      }
    }, 100);
    return () => clearInterval(id);
  }, [out.tcoil, s.tDone]);

  // 플리커: 트립 중이면 0.6초마다 8-5 / 8-6이 번갈아
  useEffect(() => {
    if (!out.tripBus) return;
    const id = setInterval(() => setS((p) => ({ ...p, flick: !p.flick })), 600);
    return () => clearInterval(id);
  }, [out.tripBus]);

  const pressBtn = (code: "PB1" | "PB0", label: string, color: "green" | "red") => {
    const key = code === "PB1" ? "pb1" : "pb0";
    const down = s[key];
    const face = color === "green" ? "#1f9d55" : "#d93636";
    return (
      <button
        aria-label={`${code} ${label}`}
        onPointerDown={() => apply({ [key]: true } as Partial<SeqState>, "press")}
        onPointerUp={() => apply({ [key]: false } as Partial<SeqState>)}
        onPointerLeave={() => down && apply({ [key]: false } as Partial<SeqState>)}
        className="group flex select-none flex-col items-center gap-1"
      >
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-[#c9d1dc] bg-[#e9edf2] shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)]">
          <span
            className={`h-8 w-8 rounded-full transition-transform duration-75 ${down ? "translate-y-0.5 scale-90" : "group-hover:brightness-110"}`}
            style={{ background: face, boxShadow: down ? "inset 0 2px 3px rgb(0 0 0 / 0.35)" : "inset 0 -3px 0 rgb(0 0 0 / 0.25)" }}
          />
        </span>
        <span className="num text-[11px] font-bold leading-none text-ink">{code}</span>
        <span className="text-[11px] leading-none text-ink-3">{label}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        {/* 도면 위에서 돌려 보기 */}
        <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <span className="text-body font-bold">
              동작 회로도 <span className="font-normal text-ink-3">· 공개문제 01번 제어회로</span>
            </span>
            <span className={`rounded-sm px-2 py-0.5 text-caption font-bold ${out.mc1 ? "bg-ok-soft text-ok-ink" : s.mccb ? "bg-primary-soft text-primary" : "bg-surface-sunken text-ink-3"}`}>
              {out.tripBus ? "트립" : out.mc2 ? "MC1 · MC2 운전" : out.mc1 ? "MC1 운전" : s.mccb ? "대기" : "전원 꺼짐"}
            </span>
          </div>
          <StatusStrip
            tone={out.tripBus ? "danger" : out.mc1 ? "ok" : "info"}
            title={out.tripBus ? "과전류 트립! 제어 전원이 끊겼어요." : out.mc2 ? "M1·M2가 차례로 돌고 있어요." : out.mc1 ? "MC1이 붙었어요. 노란 번개가 지나는 줄이 지금 전기가 흐르는 줄이에요." : s.mccb ? "제어 전원이 들어왔어요." : "MCCB가 내려가 있어요."}
            hint={out.tripBus ? "EOCR 10-4가 열리고 10-5가 닫혀 YL·BZ가 번갈아 켜져요. 리셋을 누르세요." : out.mc1 ? "" : s.mccb ? (s.mode === "M" ? "PB1을 눌러 기동해 보세요." : "자동이에요. 물이 낮으면 X가 붙어요.") : "오른쪽에서 MCCB를 올려 보세요."}
            pulse={out.tripBus ? 1 : 0}
          />
          <ExamSequence s={s} out={out} focus={focus} />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-caption text-ink-3">
            <span>
              제어선 <span className="font-semibold" style={{ color: VOLTAIC_WIRE_ENGINE_V4.colors.CONTROL_YELLOW }}>황색</span> · 모선 L1 갈색 · L3 회색 · 붙은 접점은 초록 막대
            </span>
            <span className="flex items-center gap-1.5">
              <ToneIcon tone={wiring.isValid ? "ok" : "danger"} size={14} /> 결선 규칙 <span className="num font-semibold text-ink">{wiring.score}</span>
            </span>
          </div>
        </div>

        {/* 시험판 + 동작 확인 */}
        <div className="flex flex-col gap-4">
          <div className="rounded-md border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="text-body font-bold">가상 시험판</span>
              <button onClick={() => (setS(SEQ_START), setChecks(new Set()), setElapsed(0), sfx.click())} className={`${btn.ghost} h-8 text-caption`}>
                처음 상태로
              </button>
            </div>
            <div className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-semibold text-ink-3">MCCB 주전원</span>
                  <button onClick={() => apply({ mccb: !s.mccb }, s.mccb ? "off" : "on")} className="v-press flex h-8 items-center gap-2" aria-pressed={s.mccb}>
                    <span className={`relative h-[18px] w-10 rounded-full ${s.mccb ? "bg-primary" : "bg-line-strong"} v-knob`}>
                      <span className="absolute left-[2.5px] top-[2.5px] h-[13px] w-[13px] rounded-full bg-white v-knob" style={{ transform: `translateX(${s.mccb ? 22 : 0}px)` }} />
                    </span>
                    <span className="text-body font-semibold">{s.mccb ? "올림" : "내림"}</span>
                  </button>
                </div>
                <Seg label="셀렉터 SS" value={s.mode} options={["M", "A"] as const} onChange={(m) => apply({ mode: m, hold: false }, "click")} render={(m) => (m === "M" ? "수동 M" : "자동 A")} />
                <Seg label="수위 FLS" value={s.waterLow ? "low" : "high"} options={["low", "high"] as const} onChange={(w) => apply({ waterLow: w === "low" }, "click")} render={(w) => (w === "low" ? "낮음" : "가득")} />
              </div>
              <div className="flex flex-wrap items-end justify-between gap-3 rounded-md border border-line bg-surface-sunken px-3 py-3">
                <div className="flex items-end gap-3">
                  {pressBtn("PB0", "정지", "red")}
                  {pressBtn("PB1", "기동", "green")}
                </div>
                <span className="h-12 w-px bg-line-strong" />
                <div className="flex items-end gap-2.5">
                  <PilotLamp code="RL" label="운전" color="red" on={out.rl} />
                  <PilotLamp code="GL" label="운전2" color="green" on={out.gl} />
                  <PilotLamp code="YL" label="경보" color="yellow" on={out.yl} />
                  <div className="flex flex-col items-center gap-1">
                    <span key={String(out.bz)} className={`flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#c9d1dc] ${out.bz ? "bg-[#ffd23f] v-nudge" : "bg-[#2b3a55]"}`}>
                      <PartIcon id="buzzer" size={28} />
                    </span>
                    <span className="num text-[11px] font-bold leading-none text-ink">BZ</span>
                    <span className="text-[11px] leading-none text-ink-3">부저</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => apply({ trip: true }, "danger")} disabled={!s.mccb || s.trip} className={`${!s.mccb || s.trip ? btn.disabled : btn.danger} v-press h-9 flex-1`}>
                  EOCR 트립
                </button>
                <button onClick={() => apply({ trip: false }, "click")} disabled={!s.trip} className={`${s.trip ? btn.secondary : btn.disabled} v-press h-9 flex-1`}>
                  리셋
                </button>
                <span className="num rounded-sm bg-surface-sunken px-2.5 py-1.5 text-caption text-ink-2">
                  T <b className="text-ink">{(out.tcoil ? (s.tDone ? 3 : elapsed) : 0).toFixed(1)}</b> / 3.0초
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col rounded-md border border-line bg-surface">
            <div className="flex items-baseline justify-between border-b border-line px-4 py-2.5">
              <span className="text-body font-bold">동작 확인</span>
              <span className="num text-caption text-ink-3">
                <b className="text-body text-ink">{checks.size}</b> / {CHECKS.length}
              </span>
            </div>
            <ul className="flex flex-col py-1">
              {CHECKS.map((ck) => {
                const done = checks.has(ck.id);
                return (
                  <li key={ck.id} onMouseEnter={() => setFocus(ck.rungs)} onMouseLeave={() => setFocus(null)} className="flex cursor-default items-start gap-2.5 px-4 py-1.5 hover:bg-primary-soft">
                    {done ? <ToneIcon tone="ok" size={18} /> : <span className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded-full border-2 border-line-strong" />}
                    <span className="min-w-0 text-caption">
                      <span className={`block text-body ${done ? "text-ink" : "text-ink-2"}`}>{ck.title}</span>
                      {!done && <span className="text-ink-3">{ck.how}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-auto border-t border-line px-4 py-2 text-caption text-ink-3">항목에 마우스를 올리면 그 동작에 쓰이는 줄만 회로도에 남아요.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        {/* 소켓 핀 번호 */}
        <div className="flex flex-col rounded-md border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <span className="text-body font-bold">소켓 핀 번호</span>
            <span className="num text-caption text-ink-3">Q-Net 9p 기준</span>
          </div>
          <div className="flex flex-wrap gap-1.5 border-b border-line px-3 py-2.5">
            {DEVICES.map((d) => (
              <button
                key={d.id}
                onClick={() => (sfx.click(), setDevId(d.id))}
                className={`v-press h-8 rounded-sm border px-2.5 text-caption font-semibold ${d.id === devId ? "border-primary bg-primary text-white" : "border-line-strong bg-surface text-ink-2 hover:border-primary-hover"}`}
              >
                <span className="num">{d.code}</span> <span className={d.id === devId ? "text-white/80" : "text-ink-3"}>{d.name}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col items-center gap-3 p-4">
            <SocketPins device={device} hover={hover} onHover={setHover} />
            <div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
              {usedRoles.map((r) => (
                <span key={r} className="flex items-center gap-1.5 text-caption text-ink-2">
                  <span className="h-3 w-3 rounded-full border-2" style={{ background: ROLE_STYLE[r].fill, borderColor: ROLE_STYLE[r].stroke }} />
                  {ROLE_STYLE[r].name}
                </span>
              ))}
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-px border-t border-line bg-line">
            {[...device.pins]
              .sort((a, b) => a.n - b.n)
              .map((p) => (
                <li key={p.n} onMouseEnter={() => setHover(p.n)} onMouseLeave={() => setHover(null)} className={`flex items-center gap-2 px-3 py-1.5 text-caption ${hover === p.n ? "bg-primary-soft" : "bg-surface"}`}>
                  <span className="num w-6 text-right font-bold text-ink">{p.n}</span>
                  <span className="text-ink-2">{p.label}</span>
                </li>
              ))}
          </ul>
          <p className="border-t border-line px-4 py-2.5 text-caption text-ink-2">{device.rule}</p>
        </div>

        {/* 원본 도면 */}
        <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2">
            <Seg label="" value={sheet} options={["seq", "wiring"] as const} onChange={(x) => (sfx.click(), setSheet(x), setZoom(1))} render={(x) => (x === "seq" ? "원본 회로도 7p" : "기구 내부 결선도 9p")} />
            <div className="flex items-center gap-1">
              {[1, 1.5, 2].map((z) => (
                <button key={z} onClick={() => setZoom(z)} className={`num v-press h-8 w-12 rounded-sm border text-caption font-semibold ${zoom === z ? "border-primary bg-primary text-white" : "border-line-strong text-ink-2"}`}>
                  {Math.round(z * 100)}%
                </button>
              ))}
            </div>
          </div>
          <div className="h-[460px] overflow-auto bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sheet === "seq" ? "/exam/sequence_01.png" : "/exam/internal_wiring.png"} alt={sheet === "seq" ? "공개문제 01번 시퀀스 회로도" : "기구 내부 결선도"} style={{ width: `${zoom * 100}%`, maxWidth: "none" }} className="block" />
          </div>
          <div className="flex items-center justify-between border-t border-line px-4 py-2 text-caption text-ink-3">
            <span>한국산업인력공단 2025-2026 전기기능사 실기 공개문제 01번</span>
            <span className="num">3상 3선식 AC 220V 60Hz</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 도면 틀: 구역 번호와 표제란 (실무 도면처럼) ── */

function SheetFrame({ w, h, cols, rows, no, name }: { w: number; h: number; cols: number; rows: number; no: string; name: string }) {
  const m = 8;
  const band = 12;
  const ix = m + band;
  const iw = w - ix * 2;
  const ih = h - ix * 2;
  const tb = { w: 150, h: 36 };
  const tx = w - ix - tb.w;
  const ty = h - ix - tb.h;
  const line = v("line-strong");
  const ink3 = v("ink-3");
  return (
    <g fontFamily="var(--font-jetbrains), monospace">
      <rect x={m} y={m} width={w - m * 2} height={h - m * 2} fill="none" stroke={line} />
      <rect x={ix} y={ix} width={iw} height={ih} fill="none" stroke={v("ink-3")} strokeWidth={1.2} />
      {Array.from({ length: cols }, (_, i) => {
        const x0 = ix + (iw / cols) * i;
        const cx = x0 + iw / cols / 2;
        return (
          <g key={`c${i}`}>
            {i > 0 && <path d={`M${x0} ${m} V${ix} M${x0} ${h - ix} V${h - m}`} stroke={line} />}
            <text x={cx} y={m + 9} textAnchor="middle" fontSize="8" fill={ink3}>{i + 1}</text>
            <text x={cx} y={h - m - 3} textAnchor="middle" fontSize="8" fill={ink3}>{i + 1}</text>
          </g>
        );
      })}
      {Array.from({ length: rows }, (_, i) => {
        const y0 = ix + (ih / rows) * i;
        const cy = y0 + ih / rows / 2 + 3;
        const letter = String.fromCharCode(65 + i);
        return (
          <g key={`r${i}`}>
            {i > 0 && <path d={`M${m} ${y0} H${ix} M${w - ix} ${y0} H${w - m}`} stroke={line} />}
            <text x={m + 6} y={cy} textAnchor="middle" fontSize="8" fill={ink3}>{letter}</text>
            <text x={w - m - 6} y={cy} textAnchor="middle" fontSize="8" fill={ink3}>{letter}</text>
          </g>
        );
      })}
      <g transform={`translate(${tx} ${ty})`}>
        <rect width={tb.w} height={tb.h} fill={v("surface")} stroke={v("ink-3")} strokeWidth={1.2} />
        <path d={`M0 ${tb.h / 2} H${tb.w} M64 ${tb.h / 2} V${tb.h} M112 ${tb.h / 2} V${tb.h}`} stroke={line} />
        <text x={6} y={12} fontSize="8.5" fontWeight={700} fill={v("ink")} fontFamily="var(--font-pretendard), sans-serif">
          VOLTAIC · 회로 작업판
        </text>
        <text x={6} y={30} fontSize="8" fill={v("ink-2")}>{no}</text>
        <text x={70} y={30} fontSize="8" fill={v("ink-2")} fontFamily="var(--font-pretendard), sans-serif">{name}</text>
        <text x={118} y={30} fontSize="8" fill={v("ink-2")}>NTS</text>
      </g>
    </g>
  );
}

/* ── 01·2 전선 색 (KEC 121.2) ── */

const KEC_ROWS: { type: WireType; name: string; color: string; gauge: "thick" | "thin" }[] = [
  { type: "AC_L1", name: "교류 L1", color: "갈색", gauge: "thick" },
  { type: "AC_L2", name: "교류 L2", color: "흑색", gauge: "thick" },
  { type: "AC_L3", name: "교류 L3", color: "회색", gauge: "thick" },
  { type: "AC_N", name: "중성선 N", color: "청색", gauge: "thick" },
  { type: "PE", name: "보호 접지 PE", color: "녹색 + 황색 줄무늬", gauge: "thin" },
  { type: "DC_PLUS", name: "직류 +", color: "적색", gauge: "thin" },
  { type: "DC_MINUS", name: "직류 −", color: "흑색", gauge: "thin" },
  { type: "CONTROL", name: "제어·스위치·릴레이 신호", color: "황색", gauge: "thin" },
  { type: "SIGNAL_GREEN", name: "보조 신호", color: "녹색", gauge: "thin" },
  { type: "FE", name: "기능 접지 FE", color: "분홍", gauge: "thin" },
];

function WireGuide() {
  const c = VOLTAIC_WIRE_ENGINE_V4.colors;
  const hexOf: Record<WireType, string> = {
    AC_L1: c.AC_L1, AC_L2: c.AC_L2, AC_L3: c.AC_L3, AC_N: c.AC_N, DC_PLUS: c.DC_PLUS, DC_MINUS: c.DC_MINUS,
    PE: `${c.PE_GREEN} + ${c.PE_YELLOW}`, FE: c.FE_PINK, CONTROL: c.CONTROL_YELLOW, SIGNAL_GREEN: c.SIGNAL_GREEN,
  };
  const scale = 1.6;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <ul className="divide-y divide-line rounded-md border border-line bg-surface">
        {KEC_ROWS.map((r) => (
          <li key={r.type} className="flex items-center gap-4 px-4 py-2.5">
            <svg viewBox="0 0 120 16" className="h-4 w-28 shrink-0" aria-hidden>
              {wireLayersForPath("M6 8 H114", r.type, r.gauge, scale).map((l, i) => (
                <path key={i} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeDasharray={l.strokeDasharray} strokeLinecap={l.strokeLinecap} />
              ))}
            </svg>
            <span className="min-w-0 flex-1">
              <span className="block text-body font-semibold">{r.name}</span>
              <span className="block text-caption text-ink-3">
                {r.color} · {r.gauge === "thick" ? "굵게" : "가늘게"} {VOLTAIC_WIRE_ENGINE_V4.thickness[r.type === "PE" ? "ground" : r.gauge]}px
              </span>
            </span>
            <span className="num shrink-0 text-right text-[11px] leading-4 text-ink-3">
              {r.type}
              <br />
              {hexOf[r.type]}
            </span>
          </li>
        ))}
        <li className="flex items-center gap-4 bg-surface-sunken px-4 py-3">
          <svg viewBox="0 0 120 16" className="h-4 w-28 shrink-0 overflow-visible" aria-hidden>
            <path d="M6 8 H114" fill="none" stroke={c.FAULT} strokeWidth={5} strokeLinecap="round" className="v-fault" />
          </svg>
          <span className="min-w-0 flex-1">
            <span className="block text-body font-bold">오류 전선</span>
            <span className="block text-caption text-ink-3">형광핑크 · 빛 번짐 · 빠르게 깜빡 · 원래 굵기보다 조금 굵게</span>
          </span>
          <span className="num shrink-0 text-right text-[11px] leading-4 text-ink-3">
            FAULT
            <br />
            {c.FAULT}
          </span>
        </li>
      </ul>

      <div className="flex flex-col gap-4">
        <Panel title="전선 위에 겹치는 상태">
          <svg viewBox="0 0 320 168" className="h-auto w-full">
            {[
              { y: 24, label: "기본", extra: null as React.ReactNode },
              { y: 64, label: "전류 흐름", extra: <Bolts d="M20 64 H300" dur={2.4} count={4} /> },
              { y: 104, label: "경고 (주황빛 천천히)", extra: <path d="M20 104 H300" stroke={v("warn")} strokeWidth={12} strokeLinecap="round" className="v-caution" /> },
            ].map((row) => (
              <g key={row.label}>
                {row.label.startsWith("경고") && row.extra}
                {wireLayersForPath(`M20 ${row.y} H300`, "DC_PLUS", "thin", scale).map((l, i) => (
                  <path key={i} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeLinecap="round" />
                ))}
                {!row.label.startsWith("경고") && row.extra}
                <text x={20} y={row.y - 9} fontSize="11" fontWeight={600} fill={v("ink-2")}>
                  {row.label}
                </text>
              </g>
            ))}
            <path d="M20 144 H300" stroke={c.FAULT} strokeWidth={5} strokeLinecap="round" className="v-fault" />
            <text x={20} y={135} fontSize="11" fontWeight={600} fill={v("ink-2")}>
              오류 (형광핑크)
            </text>
          </svg>
        </Panel>
        <Panel title="늘어진 전선 곡선 · 3D 받침판 실물 배선 전용">
          <svg viewBox="0 0 320 150" className="h-auto w-full">
            {[
              { p1: { x: 30, y: 30, dir: "down" as const }, p2: { x: 150, y: 30, dir: "down" as const }, type: "AC_L1", gauge: "thick" as const, lane: 0 },
              { p1: { x: 30, y: 30, dir: "down" as const }, p2: { x: 150, y: 30, dir: "down" as const }, type: "AC_N", gauge: "thick" as const, lane: 2 },
              { p1: { x: 180, y: 24, dir: "right" as const }, p2: { x: 296, y: 110, dir: "left" as const }, type: "CONTROL", gauge: "thin" as const, lane: 0 },
              { p1: { x: 180, y: 40, dir: "right" as const }, p2: { x: 296, y: 126, dir: "left" as const }, type: "PE", gauge: "thin" as const, lane: 1 },
            ].map((w, i) => {
              const d = buildVoltaicWirePathV4({ ...w.p1, terminalWireCount: 2 }, { ...w.p2, terminalWireCount: 2 }, { gauge: w.gauge, laneIndex: w.lane });
              return wireLayersForPath(d, w.type, w.gauge, 1.3).map((l, k) => (
                <path key={`${i}-${k}`} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeDasharray={l.strokeDasharray} strokeLinecap={l.strokeLinecap} />
              ));
            })}
            {[[30, 30], [150, 30], [180, 24], [296, 110], [180, 40], [296, 126]].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r={4} fill="#fff" stroke={v("ink-2")} strokeWidth={1.5} />
            ))}
          </svg>
          <p className="mt-1 text-caption text-ink-3">PLA 받침판에 실제 전선을 이을 때만 씁니다. 굵은 전선은 짧으면 U자로, 가는 전선은 무게만큼 처집니다. 회로도의 전선은 늘 90° 직각선이고, 잇는 동안만 화살표 점선입니다.</p>
        </Panel>
        <p className="text-caption text-ink-3">회로 작업판의 &lsquo;전선 색&rsquo; 버튼으로 이전 방식(네이비 → 완성 시 초록)과 바꿔 볼 수 있습니다.</p>
      </div>
    </div>
  );
}

/* ── 00 서비스 흐름 ── */

const JOURNEY = [
  ["배우기", "개념을 하나씩"],
  ["연습", "직접 만들어 보기"],
  ["실무 회로도", "현장 도면 읽기"],
  ["부품 주문", "필요한 것만 사기"],
  ["3D 결합", "받침판에 끼워 보기"],
  ["위험 테스트", "실수를 먼저 겪기"],
  ["VR 실습", "실제처럼 만들기"],
] as const;

function Journey() {
  return (
    <ol className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-4 lg:grid-cols-7">
      {JOURNEY.map(([title, sub], i) => {
        const last = i === JOURNEY.length - 1;
        return (
          <li key={title} className="relative">
            <div className="flex items-center">
              <span
                className={`num flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-caption font-bold ${
                  last ? "border-primary bg-primary text-white" : "border-line-strong bg-surface text-ink-2"
                }`}
              >
                {i + 1}
              </span>
              {!last && <span className="ml-2 hidden h-0.5 flex-1 bg-line-strong lg:block" />}
            </div>
            <p className={`mt-2.5 text-body font-bold ${last ? "text-primary" : ""}`}>{title}</p>
            <p className="text-caption text-ink-3">{sub}</p>
          </li>
        );
      })}
    </ol>
  );
}

/* ── 09 수업 · 연습 ── */

function Learning() {
  const steps = ["완성 그림 보기", "따라 만들기", "알아보기", "실험하기", "퀴즈"];
  const [picked, setPicked] = useState<number | null>(1);
  const options = [
    { t: "건전지 + 쪽만 이으면 돼요", ok: false },
    { t: "한 바퀴 빙 둘러 이어져야 해요", ok: true },
    { t: "전선이 길수록 잘 흘러요", ok: false },
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="수업 진행 표시">
        <p className="text-caption text-ink-3">3번째 수업</p>
        <p className="text-title font-bold">전자레인지 속 불빛</p>
        <ol className="mt-4 grid grid-cols-5 gap-1">
          {steps.map((st, i) => (
            <li key={st} className="flex flex-col gap-1.5">
              <span className={`h-1.5 rounded-full ${i < 2 ? "bg-ok" : i === 2 ? "bg-primary" : "bg-line"}`} />
              <span className={`text-caption ${i === 2 ? "font-bold text-primary" : i < 2 ? "text-ok-ink" : "text-ink-3"}`}>
                {i < 2 ? "✓ " : ""}
                {st}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-5 rounded-md border border-line bg-surface-sunken p-4">
          <p className="text-lead font-bold">저항은 오르막길이에요</p>
          <p className="mt-1 text-body text-ink-2">전선은 평평한 길이라 전기가 쉽게 지나가요. 저항은 오르막이라 전기가 덜 흘러요.</p>
        </div>
      </Panel>
      <Panel title="퀴즈 (고르면 바로 알려 줌)">
        <p className="text-lead font-bold">전기가 흐르려면 길이 어떻게 되어야 할까요?</p>
        <div className="mt-3 flex flex-col gap-2">
          {options.map((o, i) => {
            const chosen = picked === i;
            return (
              <button
                key={o.t}
                onClick={() => setPicked(i)}
                className={`flex items-center justify-between rounded-md border-2 px-4 py-3 text-left text-body font-semibold transition ${
                  chosen ? (o.ok ? "border-ok bg-ok-soft text-ok-ink" : "border-danger bg-danger-soft text-danger-ink") : "border-line bg-surface hover:border-primary-hover"
                }`}
              >
                {o.t}
                {chosen && <span className="text-caption font-bold">{o.ok ? "정답" : "다시 골라 보세요"}</span>}
              </button>
            );
          })}
        </div>
        {picked !== null && options[picked].ok && <p className="mt-3 text-body text-ok-ink">맞아요! 한 바퀴 이어진 길을 ‘회로’라고 해요. +15점</p>}
      </Panel>
    </div>
  );
}

/* ── 10 부품 주문 ── */

const PARTS = [
  { id: "battery_9v", name: "건전지 9V", spec: "네모난 건전지 1개", need: 1, price: 1500 },
  { id: "slideSwitch", name: "밀기 스위치", spec: "밀어서 켜고 끄는 것", need: 1, price: 300 },
  { id: "resistor", name: "저항 470Ω", spec: "LED를 지켜 주는 부품 · 10개 묶음", need: 1, price: 500 },
  { id: "led", name: "LED 빨강", spec: "5mm · 10개 묶음", need: 1, price: 1000 },
  { id: "breadboard_link", name: "점퍼 전선", spec: "꽂기만 하면 되는 전선 · 20개", need: 1, price: 3000 },
  { id: "breadboard", name: "브레드보드", spec: "납땜 없이 꽂는 판", need: 1, price: 2500 },
];
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

function Order() {
  const [qty, setQty] = useState(() => PARTS.map((p) => p.need));
  const total = PARTS.reduce((sum, p, i) => sum + p.price * qty[i], 0);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="grid gap-3 sm:grid-cols-2">
        {PARTS.map((p, i) => (
          <div key={p.name} className="flex gap-3 rounded-md border border-line bg-surface p-3">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
              <PartIcon id={p.id} size={56} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body font-bold">{p.name}</p>
              <p className="text-caption text-ink-3">{p.spec}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="num text-body font-semibold">{won(p.price)}</span>
                <span className="inline-flex items-center rounded-sm border border-line-strong">
                  <button onClick={() => setQty((q) => q.map((n, k) => (k === i ? Math.max(0, n - 1) : n)))} className="h-7 w-7 text-ink-2 hover:bg-surface-sunken">
                    −
                  </button>
                  <span className="num w-7 text-center text-body font-semibold">{qty[i]}</span>
                  <button onClick={() => setQty((q) => q.map((n, k) => (k === i ? n + 1 : n)))} className="h-7 w-7 text-ink-2 hover:bg-surface-sunken">
                    +
                  </button>
                </span>
              </div>
              <p className="mt-1 text-caption text-ok-ink">✓ 이 회로에 {p.need}개 필요</p>
            </div>
          </div>
        ))}
      </div>
      <div className="h-fit rounded-md border border-line bg-surface">
        <div className="border-b border-line px-4 py-2.5 text-body font-semibold">손전등 회로 준비물</div>
        <ul className="divide-y divide-line px-4">
          {PARTS.map((p, i) =>
            qty[i] ? (
              <li key={p.name} className="flex justify-between py-2 text-body">
                <span className="text-ink-2">
                  {p.name} <span className="num text-ink-3">× {qty[i]}</span>
                </span>
                <span className="num">{won(p.price * qty[i])}</span>
              </li>
            ) : null,
          )}
        </ul>
        <div className="flex items-baseline justify-between border-t border-line-strong px-4 py-3">
          <span className="text-body font-semibold">합계</span>
          <span className="num text-title font-bold">{won(total)}</span>
        </div>
        <div className="flex flex-col gap-2 px-4 pb-4">
          <button className={btn.primary}>쇼핑몰에서 한 번에 찾기</button>
          <button className={btn.secondary}>준비물 목록 PDF로 저장</button>
        </div>
      </div>
    </div>
  );
}

/* ── 11 실무형 회로도 ── */

const SYMBOLS = [
  { name: "건전지", code: "BT", mean: "전기를 밀어 보내는 통. 긴 쪽이 +", art: "battery", id: "battery_9v" },
  { name: "스위치", code: "SW", mean: "길을 열고 닫는 문", art: "switch", id: "slideSwitch" },
  { name: "저항", code: "R", mean: "전기가 덜 흐르게 막는 부품", art: "resistor", id: "resistor" },
  { name: "꼬마전구", code: "L", mean: "전기를 받으면 빛나요", art: "lamp", id: "lamp" },
  { name: "LED", code: "LED", mean: "한쪽으로만 전기를 받아 빛나요", art: "led", id: "led" },
] as const;

function Sym({ kind }: { kind: (typeof SYMBOLS)[number]["art"] }) {
  const st = { stroke: v("ink"), strokeWidth: 2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 64 32" className="h-8 w-16">
      {kind === "battery" && (
        <g {...st}>
          <path d="M4 16 H26 M38 16 H60" />
          <path d="M26 6 V26" />
          <path d="M34 11 V21" strokeWidth={4} />
        </g>
      )}
      {kind === "switch" && (
        <g {...st}>
          <path d="M4 16 H20 M44 16 H60 M22 15 L42 6" />
          <circle cx="20" cy="16" r="2.5" fill={v("surface")} />
          <circle cx="44" cy="16" r="2.5" fill={v("surface")} />
        </g>
      )}
      {kind === "lamp" && (
        <g {...st}>
          <path d="M4 16 H22 M42 16 H60" />
          <circle cx="32" cy="16" r="10" fill={v("surface")} />
          <path d="M25 9 L39 23 M39 9 L25 23" strokeWidth={1.5} />
        </g>
      )}
      {kind === "resistor" && <path {...st} d="M4 16 H16 L20 8 L26 24 L32 8 L38 24 L44 8 L48 16 H60" />}
      {kind === "led" && (
        <g {...st}>
          <path d="M4 16 H24 M40 16 H60" />
          <path d="M24 7 V25 L40 16 Z" fill={v("surface")} />
          <path d="M40 7 V25" />
          <path d="M44 6 L50 0 M48 10 L54 4" stroke={v("flow-ink")} strokeWidth={1.5} />
        </g>
      )}
    </svg>
  );
}

function Schematic() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="grid gap-px overflow-hidden rounded-md border border-line-strong bg-line-strong sm:grid-cols-2">
        <div className="blueprint">
          <p className="border-b border-line bg-surface px-3 py-2 text-caption font-semibold text-ink-3">실물 그림</p>
          <svg viewBox="0 0 300 200" className="h-auto w-full">
            <path d="M92 150 H120 V50 H150 M186 50 H220 V96 M220 148 V178 H40 V150 H50" fill="none" stroke={v("wire-done")} strokeWidth={3} strokeLinejoin="round" />
            <PartImg id="battery_9v" cx={70} cy={146} size={72} />
            <PartImg id="slideSwitch" cx={168} cy={50} size={52} />
            <PartImg id="lamp-on" cx={220} cy={122} size={64} />
          </svg>
        </div>
        <div className="bg-surface">
          <p className="border-b border-line px-3 py-2 text-caption font-semibold text-ink-3">회로도 · 현장에서 쓰는 그림</p>
          <svg viewBox="0 0 300 200" className="h-auto w-full bg-surface">
            <g stroke={v("ink")} strokeWidth={2} fill="none" strokeLinecap="round">
              <path d="M60 150 V50 H130 M170 50 H240 V90 M240 120 V160 H60 V160" />
              <path d="M44 128 H76" />
              <path d="M52 138 H68" strokeWidth={4} />
              <path d="M60 128 V150 M60 138 V160" />
              <path d="M132 50 L166 38" />
              <circle cx="130" cy="50" r="3" fill="#fff" />
              <circle cx="170" cy="50" r="3" fill="#fff" />
              <circle cx="240" cy="105" r="13" fill="#fff" />
              <path d="M231 96 L249 114 M249 96 L231 114" strokeWidth={1.5} />
            </g>
            {[
              [86, 138, "건전지", "BT1", "start"],
              [150, 28, "스위치", "SW1", "middle"],
              [222, 110, "꼬마전구", "L1", "end"],
            ].map(([x, y, n, c, anchor]) => (
              <text key={String(c)} x={Number(x)} y={Number(y)} textAnchor={anchor as "start" | "middle" | "end"} fontSize="12" fontWeight={700} fill={v("ink")}>
                {n} <tspan className="num" fontWeight={400} fill={v("ink-3")}>{c}</tspan>
              </text>
            ))}
          </svg>
        </div>
      </div>
      <Panel title="기호 읽는 법">
        <ul className="divide-y divide-line">
          {SYMBOLS.map((sy) => (
            <li key={sy.name} className="flex items-center gap-3 py-2.5">
              <PartIcon id={sy.id} size={40} />
              <span className="text-ink-disabled">→</span>
              <Sym kind={sy.art} />
              <div className="min-w-0">
                <p className="text-body font-bold">
                  {sy.name} <span className="num text-caption font-normal text-ink-3">{sy.code}</span>
                </p>
                <p className="text-caption text-ink-2">{sy.mean}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-caption text-ink-3">회로도 위 영어 기호(BT1, SW1)는 부품 번호예요. 한글 이름을 먼저, 번호는 작게 같이 씁니다.</p>
      </Panel>
    </div>
  );
}

/* ── 12 3D 부품 보기 · 결합 ── */

const MODELS = PART_ICONS.filter(([id]) => id !== "battery_3v");

function Assembly() {
  const [model, setModel] = useState<string>("led");
  const [spin, setSpin] = useState(true);
  const current = MODELS.find(([id]) => id === model)!;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <span className="text-body font-bold">
            부품 보기 <span className="font-normal text-ink-3">· {current[1]}</span>
          </span>
          <button
            onClick={() => setSpin((s) => !s)}
            className={`h-8 rounded-sm border px-2.5 text-caption font-semibold transition ${spin ? "border-primary bg-primary-soft text-primary" : "border-line text-ink-2 hover:border-primary-hover"}`}
          >
            저절로 돌기 {spin ? "켜짐" : "꺼짐"}
          </button>
        </div>
        <div className="h-[380px]">
          <PartViewer3D id={model} autoRotate={spin} />
        </div>
        <p className="border-t border-line px-4 py-2 text-caption text-ink-3">끌어서 돌리고, 휠로 확대해요. VR 실험실에서 쓰는 모델과 같은 파일이에요.</p>
      </div>
      <div className="rounded-md border border-line bg-surface">
        <div className="flex items-baseline justify-between border-b border-line px-4 py-2.5">
          <span className="text-body font-bold">부품 고르기</span>
          <span className="num text-caption text-ink-3">{MODELS.length}개</span>
        </div>
        <div className="grid max-h-[416px] grid-cols-3 gap-1.5 overflow-y-auto p-2.5 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
          {MODELS.map(([id, name]) => (
            <button
              key={id}
              onClick={() => setModel(id)}
              className={`flex flex-col items-center gap-1 rounded-sm border px-1 pb-1.5 pt-1 text-[11px] font-semibold leading-tight transition ${
                id === model ? "border-primary bg-primary-soft text-primary" : "border-transparent text-ink-2 hover:border-primary-hover hover:bg-surface-sunken"
              }`}
            >
              <PartIcon id={id} size={48} />
              {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const PRINT_STEPS = [
  { title: "받침판 확인", hint: "출력한 받침판의 홈 네 곳을 확인해요." },
  { title: "건전지 넣기", hint: "+ 단자가 오른쪽을 보게 눕혀 넣어요." },
  { title: "스위치 끼우기", hint: "꺼짐 쪽으로 밀어 둔 채 끼워요." },
  { title: "저항 올리기", hint: "받침 두 개 위에 걸쳐 올려요. 방향은 상관없어요." },
  { title: "LED 꽂기", hint: "긴 다리(+)가 저항 쪽을 보게 꽂아요." },
  { title: "전선 잇기", hint: "+ 에서 출발해 한 바퀴 돌아 − 로 와요." },
  { title: "켜서 검사", hint: "실수를 넣어 보고 위험한지 확인해요. 통과하면 VR로 가요." },
];

function PrintBuild() {
  const lab = useCircuitLab(DEFAULT_SETUP);
  const { setup: cs, result: cr, issues: ci, update: setCheck } = lab;
  const [step, setStep] = useState(0);
  const [exploded, setExploded] = useState(false);
  const [auto, setAuto] = useState(false);
  const last = PRINT_STEPS.length - 1;
  useEffect(() => {
    if (!auto || step >= last) return;
    const t = setTimeout(() => setStep((s) => Math.min(last, s + 1)), 1700);
    return () => clearTimeout(t);
  }, [auto, step, last]);
  const playing = auto && step < last;
  const go = (n: number) => {
    setAuto(false);
    setStep(Math.max(0, Math.min(last, n)));
  };
  const cur = PRINT_STEPS[step];
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <span className="text-body font-bold">
            받침판에 끼우기 <span className="font-normal text-ink-3">· 손전등</span>
          </span>
          <span className="num rounded-sm bg-surface-sunken px-2 py-0.5 text-caption text-ink-3">PLA 출력물 · 124 × 74 mm</span>
        </div>
        <div className={`border-l-4 px-4 py-2 text-body ${step === last ? "border-ok bg-ok-soft" : "border-primary bg-primary-soft"}`}>
          <b className={step === last ? "text-ok-ink" : "text-primary"}>
            {step + 1}. {cur.title}
          </b>{" "}
          <span className="text-ink-2">{cur.hint}</span>
        </div>
        <div className="h-[420px]">
          <PrintAssembly3D
            step={step}
            exploded={exploded}
            faults={{
              reversed: cs.reversed,
              noResistor: cs.resistor === 0,
              short: cs.short,
              burned: cs.burned,
              brightness: cr.brightness,
              hotResistor: cr.pResistor > 0.25,
              hotBattery: cs.short,
            }}
          />
        </div>
      </div>
      <div className="flex flex-col rounded-md border border-line bg-surface">
        <div className="flex items-baseline justify-between border-b border-line px-4 py-2.5">
          <span className="text-body font-bold">끼우는 순서</span>
          <span className="num text-caption text-ink-3">
            {step + 1} / {PRINT_STEPS.length}
          </span>
        </div>
        {step === last ? (
          <div className="flex flex-1 flex-col gap-3 p-3">
            <p className="text-body font-bold">켜서 검사하기</p>
            <p className="-mt-2 text-caption text-ink-3">실수를 일부러 넣어 보고, 받침판에서 무슨 일이 생기는지 확인해요. 통과하면 VR 시연이 열려요.</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              <Seg label="건전지" value={cs.volts} options={[3, 9, 12] as const} onChange={(x) => setCheck({ volts: x }, "click")} render={(x) => `${x}V`} />
              <Seg label="저항" value={cs.resistor ? "on" : "off"} options={["on", "off"] as const} onChange={(x) => setCheck({ resistor: x === "on" ? 470 : 0 }, "click")} render={(x) => (x === "on" ? "470Ω" : "빼기")} />
              <Seg label="LED" value={cs.reversed ? "rev" : "fwd"} options={["fwd", "rev"] as const} onChange={(x) => setCheck({ reversed: x === "rev" }, "click")} render={(x) => (x === "fwd" ? "바르게" : "거꾸로")} />
              <Seg label="합선 전선" value={cs.short ? "on" : "off"} options={["off", "on"] as const} onChange={(x) => setCheck({ short: x === "on" }, "click")} render={(x) => (x === "off" ? "없음" : "있음")} />
            </div>
            <ul key={lab.pulse} className="flex flex-col gap-1.5">
              {ci.map((i) => (
                <li key={i.code} className={`flex gap-2 rounded-sm border-l-4 px-2.5 py-2 ${TONE_STRIP[i.level]} ${i.level === "danger" || i.level === "warn" ? "v-strip-in" : ""}`}>
                  <ToneIcon tone={i.level} size={18} />
                  <span className="min-w-0 text-caption">
                    <b className={`block text-body ${TONE_INK[i.level]}`}>{i.title}</b>
                    <span className="text-ink-2">{i.why}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="num grid grid-cols-3 gap-px overflow-hidden rounded-sm border border-line bg-line text-center">
              {[
                ["미는 힘", cr.vTerminal.toFixed(2), "V"],
                ["흐르는 양", cs.short ? cr.current.toFixed(2) : (cr.iLoad * 1000).toFixed(1), cs.short ? "A" : "mA"],
                ["밝기", String(Math.round(cr.brightness * 100)), "%"],
              ].map(([k, n, u]) => (
                <div key={k} className="bg-surface px-2 py-1.5">
                  <p className="font-sans text-caption text-ink-3">{k}</p>
                  <p className="text-lead font-semibold tabular-nums">
                    {n}
                    <span className="ml-0.5 text-caption text-ink-3">{u}</span>
                  </p>
                </div>
              ))}
            </div>
            {cs.burned && (
              <button onClick={() => setCheck({ burned: false }, "press")} className={`${btn.secondary} v-press`}>
                새 LED로 바꾸기
              </button>
            )}
            <button className={`${ci[0].level === "ok" ? btn.primary : btn.disabled} v-press mt-auto`} disabled={ci[0].level !== "ok"}>
              {ci[0].level === "ok" ? "통과! VR에서 시연하기" : "문제를 고치면 VR 시연이 열려요"}
            </button>
          </div>
        ) : (
        <ol className="flex flex-1 flex-col gap-0.5 p-2">
          {PRINT_STEPS.map((st, i) => {
            const state = i < step ? "done" : i === step ? "now" : "todo";
            return (
              <li key={st.title}>
                <button
                  onClick={() => go(i)}
                  className={`flex w-full items-center gap-3 rounded-sm px-2 py-1.5 text-left transition ${state === "now" ? "bg-primary-soft" : "hover:bg-surface-sunken"}`}
                >
                  <span
                    className={`num flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-caption font-bold ${
                      state === "done" ? "bg-ok text-white" : state === "now" ? "bg-primary text-white" : "border border-line-strong text-ink-3"
                    }`}
                  >
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <span className={`text-body ${state === "now" ? "font-bold text-primary" : state === "done" ? "text-ink-2" : "text-ink-3"}`}>{st.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        )}
        <div className="flex flex-col gap-2 border-t border-line p-3">
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => go(step - 1)} disabled={step === 0} className={step === 0 ? btn.disabled : btn.secondary}>
              이전
            </button>
            <button onClick={() => go(step + 1)} disabled={step === last} className={step === last ? btn.disabled : btn.primary}>
              다음
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                if (step >= last) setStep(0);
                setAuto((a) => !a || step >= last);
              }}
              className={`${btn.ghost} flex-1`}
            >
              {playing ? "멈추기" : "처음부터 저절로"}
            </button>
            <button onClick={() => setExploded((e) => !e)} className={`${exploded ? btn.primary : btn.ghost} flex-1`}>
              띄워서 보기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 13 위험 시뮬레이션 ── */

function Gauge({ level }: { level: number }) {
  // level 0~100
  return (
    <div>
      <div className="relative flex h-2.5 overflow-hidden rounded-full">
        <span className="flex-1 bg-ok" />
        <span className="flex-1 bg-warn" />
        <span className="flex-1 bg-danger" />
      </div>
      <div className="relative h-3">
        <span className="absolute -top-1 h-0 w-0 -translate-x-1/2 border-x-[6px] border-b-[8px] border-x-transparent border-b-ink" style={{ left: `${level}%` }} />
      </div>
      <div className="flex justify-between text-caption text-ink-3">
        <span>안전</span>
        <span>주의</span>
        <span>위험</span>
      </div>
    </div>
  );
}

/** 위험 테스트마다 실제로 계산한 값을 한계와 견준다 */
function measure(id: string, r: Result): { value: string; limit: string; ratio: number } {
  switch (id) {
    case "short":
      return { value: `${fmtA(r.iShort)} 흐름`, limit: "보통은 0.02A", ratio: r.iShort / 1 };
    case "no-resistor":
      return { value: `${fmtA(r.iLoad)} 흐름`, limit: "LED 알맞은 양 20mA", ratio: r.iLoad / 0.02 };
    case "led-reverse":
      return { value: `거꾸로 ${fmtV(r.vLoad)}`, limit: "견디는 건 5V까지", ratio: r.vLoad / 5 };
    case "lamp-over":
      return { value: `${fmtV(r.vLoad)} 걸림`, limit: "꼬마전구는 3V", ratio: r.vLoad / 3 };
    case "res-hot":
      return { value: `${fmtW(r.pResistor)} 열`, limit: "견디는 건 0.25W", ratio: r.pResistor / 0.25 };
    case "led-bright":
      return { value: `${fmtmA(r.iLoad)} 흐름`, limit: "LED 알맞은 양 20mA", ratio: r.iLoad / 0.02 };
    default:
      return { value: "220V", limit: "몸에 위험한 건 30V부터", ratio: 220 / 30 };
  }
}

const levelOf = (ratio: number) => Math.max(8, Math.min(100, Math.round(50 + 25 * Math.log2(Math.max(ratio, 0.1)))));

function Danger() {
  const tryIt = (setup: Setup) => {
    sfx.press();
    window.dispatchEvent(new CustomEvent(PRESET_EVENT, { detail: setup }));
  };
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {SCENARIOS.map((d) => {
        const m = measure(d.id, simulate(d.setup ?? DEFAULT_SETUP));
        // 진단이 '위험'이면 아주 위험, '경고'면 주의. 게이지는 한계와 견준 정도.
        const severe = d.setup ? step(d.setup).issues[0].level === "danger" : true;
        const level = Math.max(levelOf(m.ratio), severe ? 86 : 0);
        return (
          <div key={d.id} className="flex flex-col rounded-md border border-line bg-surface">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <p className="flex items-center gap-2.5 text-lead font-bold">
                <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-surface-sunken">
                  <PartIcon id={d.part} size={36} />
                </span>
                {d.title}
              </p>
              <span className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-caption font-bold ${severe ? "bg-danger-soft text-danger-ink" : "bg-warn-soft text-warn-ink"}`}>
                <ToneIcon tone={severe ? "danger" : "warn"} size={12} />
                {severe ? "아주 위험" : "주의"}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-3 px-4 py-3">
              <p className="text-body text-ink-2">
                <b className="text-ink">해 볼 실수</b> · {d.how}
              </p>
              <div className="flex items-baseline justify-between gap-2 rounded-sm bg-surface-sunken px-3 py-2">
                <span className={`num text-lead font-semibold tabular-nums ${severe ? "text-danger-ink" : "text-warn-ink"}`}>{m.value}</span>
                <span className="text-caption text-ink-3">{m.limit}</span>
              </div>
              <Gauge level={level} />
              <p className="text-body text-ink-2">
                <b className="text-ink">실제였다면</b> · {d.real}
              </p>
              <p className="text-body text-ok-ink">
                <b>안전하게</b> · {d.fix}
              </p>
            </div>
            <div className="border-t border-line px-4 py-3">
              {d.setup ? (
                <button onClick={() => tryIt(d.setup!)} className={`${btn.secondary} v-press w-full`}>
                  작업판에서 해 보기
                </button>
              ) : (
                <button className={`${btn.disabled} w-full`} disabled>
                  VR에서만 해 볼 수 있어요
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── 14 VR 입장 준비 ── */

function VrReady() {
  const items = [
    { t: "수업 5개 끝내기", done: 5, of: 5 },
    { t: "연습 회로 3개 직접 만들기", done: 3, of: 3 },
    { t: "위험 테스트 4가지 해 보기", done: 2, of: 4 },
    { t: "3D 부품 결합 1번 해 보기", done: 0, of: 1 },
  ];
  const left = items.filter((i) => i.done < i.of).length;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Panel title="VR 실험실에 들어가기 전에">
        <ul className="flex flex-col gap-3">
          {items.map((i) => {
            const ok = i.done >= i.of;
            return (
              <li key={i.t}>
                <div className="flex items-center justify-between text-body">
                  <span className={`flex items-center gap-2 ${ok ? "text-ink-2" : "font-semibold text-ink"}`}>
                    <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${ok ? "bg-ok text-white" : "border border-line-strong"}`}>{ok ? "✓" : ""}</span>
                    {i.t}
                  </span>
                  <span className="num text-caption text-ink-3">
                    {i.done} / {i.of}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className={`h-full ${ok ? "bg-ok" : "bg-primary"}`} style={{ width: `${(i.done / i.of) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>
      <div className="flex flex-col justify-between gap-4 rounded-md border border-line bg-surface p-5">
        <div>
          <p className="text-title font-bold">거의 다 왔어요</p>
          <p className="mt-1 text-body text-ink-2">{left}가지만 더 하면 VR 실험실 문이 열려요. 위험한 실수는 여기서 먼저 겪어 보고 들어가요.</p>
        </div>
        <button className={`${btn.disabled} w-full`} disabled>
          VR 실험실 들어가기 · {left}개 남음
        </button>
      </div>
    </div>
  );
}

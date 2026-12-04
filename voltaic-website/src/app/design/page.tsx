"use client";

import { useRef, useState } from "react";
import {
  DEFAULT_SETUP,
  OHM_OPTIONS,
  flowSpeed,
  ohmLabel,
  simulate,
  type Level,
  type Ohms,
} from "./circuit";
import { sfx } from "./sound";
import { FDEF, GRID, LEAD, SAMPLE, cleanLayout, runFree, termKey, termPos, unconnected, wirePaths, wirePoints, type FCircuit, type FType, type Term } from "./freeCircuit";
import { VOLTAIC_WIRE_ENGINE_V4, buildVoltaicWirePathV4, wireLayersForPath, type WireType } from "./wire";

import { BoltMark, Board, Journey, Learning, Order, Schematic, Assembly, PrintBuild, Danger, VrReady } from "./sections";
import { v, btn, StatusStrip, Panel, Readout, PanelButton, PilotLamp, Seg, Bolts, PART_ICONS, PartIcon, PartImg, SheetFrame, Logo, SoundToggle, SOUND_OF, ToneIcon, Diagnostic, ExamParts, FREE_PALETTE, imgOf } from "./kit";
// 3D 뷰어는 브라우저에서만 그린다
/**
 * 디자인 시스템 미리보기 (/design)
 * 초보자용 VOLTAIC의 색·글자·상태·컴포넌트를 실제 값으로 보여준다. 팀원에게 전달하는 스타일 가이드의 원본이다.
 */

const COLORS: { group: string; items: { name: string; token: string; hex: string; use: string }[] }[] = [
  {
    group: "바탕, 면, 선",
    items: [
      { name: "도면 용지", token: "paper", hex: "#EDF2F9", use: "회로판, 화면 바탕" },
      { name: "모눈 (가는 선)", token: "paper-grid", hex: "#D9E3F0", use: "회로판 모눈" },
      { name: "모눈 (굵은 선)", token: "paper-grid-major", hex: "#C2D2E7", use: "4칸마다 굵은 모눈" },
      { name: "패널", token: "surface", hex: "#FFFFFF", use: "패널, 카드" },
      { name: "들어간 칸", token: "surface-sunken", hex: "#F5F8FC", use: "패널 안 칸, 입력칸" },
      { name: "구분선", token: "line", hex: "#D2DCEA", use: "구분선, 테두리" },
      { name: "진한 선", token: "line-strong", hex: "#A7B8D0", use: "부품 테두리" },
    ],
  },
  {
    group: "글자",
    items: [
      { name: "글자", token: "ink", hex: "#0F1B2D", use: "제목, 본문" },
      { name: "보조 글자", token: "ink-2", hex: "#3D4B62", use: "설명" },
      { name: "작은 글자", token: "ink-3", hex: "#66758C", use: "라벨, 도움말" },
      { name: "흐린 글자", token: "ink-disabled", hex: "#A3AEBD", use: "누를 수 없음" },
    ],
  },
  {
    group: "버튼 / 선택",
    items: [
      { name: "네이비", token: "primary", hex: "#1E3A8A", use: "버튼, 선택한 것" },
      { name: "진한 네이비", token: "primary-strong", hex: "#142A66", use: "버튼 누를 때" },
      { name: "밝은 네이비", token: "primary-hover", hex: "#4A67C7", use: "마우스를 올렸을 때" },
      { name: "옅은 네이비", token: "primary-soft", hex: "#E2E8F6", use: "선택한 칸 바탕" },
    ],
  },
  {
    group: "상태 / 전선",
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
  { name: "큰 제목", px: 28, weight: 700, sample: "회로를 만들면 불이 켜집니다" },
  { name: "제목", px: 20, weight: 700, sample: "스위치로 켜고 끄는 손전등" },
  { name: "강조 본문", px: 16, weight: 600, sample: "전압은 전기를 밀어 주는 힘입니다" },
  { name: "본문", px: 14, weight: 400, sample: "건전지의 + 에서 나온 전기는 한 바퀴를 돌아 − 로 돌아와야 흐릅니다." },
  { name: "작은 글자", px: 12, weight: 500, sample: "2번째 수업 / 3분이면 됩니다" },
];

/** 부품은 실물 3D 그림(public/parts/*.png). VR과 같은 모델을 같은 조명·각도로 찍었다. */
/** 상태 표시: 색과 모양이 둘 다 달라 흑백에서도 구분된다 */
const TONES: { tone: Level; name: string; shape: string }[] = [
  { tone: "ok", name: "성공", shape: "초록 동그라미 / 체크" },
  { tone: "warn", name: "경고", shape: "주황 세모 / 느낌표" },
  { tone: "danger", name: "위험", shape: "빨강 팔각형 / 엑스" },
  { tone: "info", name: "알림", shape: "네이비 동그라미 / i" },
];

/** 직접 그린 상태 아이콘. 경고는 노랑(전류)과 헷갈리지 않게 주황 세모. */
/** 실물 부품 그림 */
/** SVG 안에 실물 부품 그림을 가운데 기준으로 놓는다 */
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
          no="01, 2"
          title="전선 색"
          note="전선은 한국전기설비규정 KEC 121.2 식별 색을 따릅니다. 색은 전선의 역할을 말하고, 전류, 경고, 오류는 그 위에 겹쳐 보여 줍니다. 잘못된 전선만 형광핑크로 바뀌고 빛이 번지며 깜빡입니다."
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
                  <li>숫자는 고정폭(JetBrains Mono), 자리가 흔들리지 않게</li>
                  <li>단위는 숫자보다 한 단계 작고 옅게, 한 칸 띄움</li>
                  <li>전압 소수 둘째 자리, 전류는 mA 소수 한 자리, 전력 소수 둘째 자리</li>
                  <li>라벨은 숫자 위 12px, 이름 먼저 / 단위 이름은 옅게</li>
                  <li>숫자 칸끼리는 1px 선으로 붙이고 안쪽 여백 12px</li>
                  <li>경고, 위험일 때는 숫자 색만 바꾸고 크기는 그대로</li>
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

        <Section no="03" title="간격, 모서리, 그림자" note="간격은 4px 단위. 모서리는 4px, 8px 두 단계만 써서 너무 동글동글한 장난감 느낌을 피합니다.">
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
          <Label>부품 / 실물 3D 그림</Label>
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
              <Label>상태 표시 / 직접 그린 모양 4가지</Label>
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
          note="색만 바꾸지 않고 두께, 점선, 표시를 같이 바꿉니다. 흑백으로 봐도 구분돼야 합니다."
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

        <Section no="07" title="공통 컴포넌트" note="버튼, 숫자 칸, 건전지 고르기, 진단 카드. 진단 카드는 '무슨 일, 왜, 이렇게 해 보십시오' 세 칸이고 모두 쉬운 말로 씁니다.">
          <Components />
        </Section>

        <Section no="08" title="회로 작업판" note="정해진 손전등 회로로 실험하는 작업판입니다. 아래 실험 조건을 바꾸면 전원이 먼저 꺼지고, 제어반 PB1을 눌러야 회로도에 전기가 흐릅니다. 지금 상태는 RL, GL 램프로, 전기가 지나가는 순서는 ①②③ 번호로 보여 줍니다.">
          <Board />
        </Section>

        <Section
          no="08, 2"
          title="자유 회로도"
          note="부품을 직접 놓고 단자끼리 이어 보는 편집기입니다. 잇는 동안에는 지나간 길이 화살표 점선으로 따라오고, 단자에 놓으면 90° 직각 전선이 됩니다. 급하게 놓아 흐트러져도 '깔끔하게 정리' 한 번이면 격자에 맞춰 정돈됩니다. 부품을 바꾸면 전원이 먼저 꺼지고, PB1을 눌러야 전기가 흐릅니다."
        >
          <FreeBoard />
        </Section>

        <Section
          no="08, 3"
          title="병목 보기 (미리보기)"
          note="회로에서 전압을 가장 많이 쓰는 곳을 남색 띠로 조용히 감싸 주는 보기 모드입니다. 설명 없이도 '여기가 핵심 부하구나'를 짚게 합니다. 저항값을 바꿔 보면 주인공이 바뀌는 걸 볼 수 있습니다."
        >
          <Bottleneck />
        </Section>

        <Section no="09" title="수업 / 연습" note="수업은 늘 같은 다섯 걸음으로 진행합니다. 퀴즈는 고르는 즉시 맞았는지 보여 주고, 틀려도 다시 고를 수 있습니다.">
          <Learning />
        </Section>

        <Section no="10" title="부품 주문" note="만든 회로에 필요한 부품을 그대로 장바구니로 옮깁니다. 이름은 쉽게, 규격은 한 줄로, 값은 원 단위로 보여 줍니다.">
          <Order />
        </Section>

        <Section no="11" title="실무형 회로도" note="실제 현장 회로도는 기호로 그립니다. 처음 보는 사람도 읽을 수 있게 그림과 회로도를 나란히 놓고, 기호마다 실제 모습과 한글 이름을 붙입니다.">
          <Schematic />
        </Section>

        <Section no="12" title="3D 부품 보기 / 결합" note="VR 실험실과 같은 3D 모델을 씁니다. 먼저 부품을 돌려 보며 생김새를 익히고, 3D 프린터로 뽑은 받침판에 하나씩 끼워 회로를 완성합니다. 받침판은 STL로 받아 직접 출력할 수 있습니다.">
          <Assembly />
          <PrintBuild />
        </Section>

        <Section no="13" title="위험 시뮬레이션" note="일어날 수 있는 위험한 실수를 모두 여기서 먼저 해 봅니다. 숫자는 계산 엔진이 실제로 계산한 값이고, 한계와 견준 정도를 게이지로 보여 줍니다. 작업판에서 해 보기를 누르면 그 실수가 회로 작업판에 그대로 걸립니다.">
          <Danger />
        </Section>

        <Section no="14" title="VR 입장 준비" note="공부, 연습, 위험 테스트를 마치면 VR 실험실 문이 열립니다. 남은 것이 무엇인지 한눈에 보이게 합니다.">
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
            전기를 처음 배우는 사람을 위한 회로 시뮬레이터. 2D 사이트와 VR 실험실이 같은 규칙으로 보이도록 정한 색, 글자, 상태 기준입니다.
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
    경고: "주황 점선 고리 / 아직 안 이어짐",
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

function Feedback() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="flex flex-col gap-2">
        <Label>회로판 위쪽 상태 줄 (늘 한 줄, 누르지 않아도 됨)</Label>
        <StatusStrip tone="ok" title="완성. 불이 켜졌습니다." hint="전기가 한 바퀴를 돌고 있습니다." />
        <StatusStrip tone="warn" title="길이 한 군데 끊겼습니다." hint="주황 점선이 비어 있는 곳입니다." />
        <StatusStrip tone="danger" title="합선이 발생했습니다. 전원부 과열 위험이 있습니다." hint="빨간 전선을 빼 주십시오." />
        <StatusStrip tone="info" title="스위치가 꺼져 있습니다." hint="켜면 전기가 지나갑니다." />
      </div>
      <div>
        <Label>문제 난 곳 옆 꼬리표 (고치면 저절로 사라짐)</Label>
        <div className="blueprint relative mt-2 overflow-hidden rounded-md border border-line-strong">
          <div className="flex items-center gap-1.5 border-b border-warn bg-warn-soft/90 px-3 py-1.5 text-caption font-semibold text-warn-ink"><ToneIcon tone="warn" size={14} /> 길이 한 군데 끊겼습니다.</div>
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
                여기가 비었습니다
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
            아직 못 누릅니다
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
              what="합선입니다"
              why="건전지의 + 와 − 가 부품 없이 전선으로 바로 이어졌습니다. 전기가 한꺼번에 몰려서 건전지가 뜨거워집니다."
              todo="빨간 전선 빼기"
            />
            <Diagnostic
              tone="warn"
              what="길이 한 군데 끊겼습니다"
              why="전기는 + 에서 나와 한 바퀴 돌아 − 로 돌아와야 흐릅니다. 스위치와 꼬마전구 사이가 비어 있습니다."
              todo="빈 곳 이어 보기"
            />
            <Diagnostic
              tone="ok"
              what="완성. 불이 켜졌습니다"
              why="건전지 3V가 꼬마전구를 밀어서 0.3A가 흐릅니다. 꼬마전구에 딱 맞는 세기입니다."
              todo="다음 수업으로"
            />
          </div>
        </Panel>
      </div>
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
        🔋 건전지를 몇 개 이어 쓸지 고릅니다. 많을수록 <b className="text-ink">미는 힘(전압)</b>이 세집니다.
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
    { e: "🖐️", title: "만들기", sub: "부품을 놓고 잇습니다" },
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

/* ── 회로판 ── */

/** 전기기능사 제어반의 누름 버튼 (PB1 초록 · PB2 빨강) */
/** 전기기능사 제어반의 표시등 (RL 운전 · GL 정지) */
/* ── 실험 상태: 계산 + 소리 + 반응 ── */

/** 진단의 '이렇게 해 보세요'를 바로 실행 */
/** 회로판 위 꼬리표: 문제 난 부품 바로 옆 */
/* ── 08·2 자유 회로도: 직접 놓고 잇는 편집기 ── */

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
          <p className="text-caption text-ink-3">눌러서 놓고, 끌어서 옮깁니다</p>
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
          <p className="mt-1">단자 동그라미에서 끌어 다른 단자에 놓으면 이어집니다. 가까우면 착 붙고, 이을 수 있으면 초록 고리, 안 되면 빨강 고리입니다.</p>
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
          {!sel && <span className="text-caption text-ink-3">부품이나 전선을 누르면 여기서 바꿀 수 있습니다. 바꾸면 전원이 먼저 꺼집니다.</span>}
          {selPart && (
            <>
              <span className="flex items-center gap-2 text-body font-semibold">
                <PartIcon id={imgOf(selPart, false)} size={28} /> {selPart.id} / {FDEF[selPart.type].name}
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
                  여기서 <tspan className="num">{main.v.toFixed(1)}V</tspan>를 씁니다 / {share(main.v)}%
                </text>
              </g>
            )}
          </svg>
        </div>
        {/* 건전지 전압을 어디서 쓰는지 한 줄 막대 */}
        <div className="border-t border-line px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between text-caption">
            <span className="font-semibold text-ink-2">건전지 전압을 어디서 씁니까</span>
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
        <Panel title="어떻게 보입니까">
          <ul className="flex flex-col gap-2 text-caption text-ink-2">
            <li><b className="text-ink">진한 남색 띠</b> — 전압을 가장 많이 쓰는 부품 한 곳</li>
            <li><b className="text-ink">점선 띠</b> — 두 번째로 많이 쓰는 곳</li>
            <li><b className="text-ink">말풍선 하나</b> — 주인공에만, 숫자는 V와 %로</li>
            <li><b className="text-ink">아래 막대</b> — 건전지 전압이 어디로 나뉘는지</li>
          </ul>
        </Panel>
        <Panel title="쓰는 규칙">
          <ul className="flex flex-col gap-2 text-caption text-ink-2">
            <li>버튼으로 켜고 끄는 보기 모드입니다. 기본은 꺼짐.</li>
            <li>색은 네이비만 씁니다. 주황, 빨강은 경고, 위험 전용이라 쓰지 않습니다.</li>
            <li>저항값을 바꾸면 띠와 막대가 바로 따라 움직입니다.</li>
            <li>문제가 있을 때(경고, 위험)는 병목보다 원인 표시가 먼저입니다.</li>
          </ul>
        </Panel>
      </aside>
    </div>
  );
}

/* ── 15 전기기능사 회로도 부품: 소켓 핀 번호 · 배선 검증 · 도면 ── */

/* 01번 제어회로: 도면 위에서 직접 돌려 보는 회로도 */

/* ── 도면 틀: 구역 번호와 표제란 (실무 도면처럼) ── */

/* ── 01·2 전선 색 (KEC 121.2) ── */

const KEC_ROWS: { type: WireType; name: string; color: string; gauge: "thick" | "thin" }[] = [
  { type: "AC_L1", name: "교류 L1", color: "갈색", gauge: "thick" },
  { type: "AC_L2", name: "교류 L2", color: "흑색", gauge: "thick" },
  { type: "AC_L3", name: "교류 L3", color: "회색", gauge: "thick" },
  { type: "AC_N", name: "중성선 N", color: "청색", gauge: "thick" },
  { type: "PE", name: "보호 접지 PE", color: "녹색 + 황색 줄무늬", gauge: "thin" },
  { type: "DC_PLUS", name: "직류 +", color: "적색", gauge: "thin" },
  { type: "DC_MINUS", name: "직류 −", color: "흑색", gauge: "thin" },
  { type: "CONTROL", name: "제어, 스위치, 릴레이 신호", color: "황색", gauge: "thin" },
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
                {r.color} / {r.gauge === "thick" ? "굵게" : "가늘게"} {VOLTAIC_WIRE_ENGINE_V4.thickness[r.type === "PE" ? "ground" : r.gauge]}px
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
            <span className="block text-caption text-ink-3">형광핑크, 빛 번짐, 빠르게 깜빡, 원래 굵기보다 조금 굵게</span>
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
        <Panel title="늘어진 전선 곡선 / 3D 받침판 실물 배선 전용">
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

/* ── 09 수업 · 연습 ── */

/* ── 10 부품 주문 ── */

/* ── 11 실무형 회로도 ── */

/* ── 12 3D 부품 보기 · 결합 ── */

/* ── 13 위험 시뮬레이션 ── */

/** 위험 테스트마다 실제로 계산한 값을 한계와 견준다 */
/* ── 14 VR 입장 준비 ── */

import { SCENARIOS } from "../design/circuit";
import type { Progress } from "./progress";

/** 처음 쓰는 사람이 따라가는 다섯 걸음. 메뉴·홈·페이지 위 단계 표시줄이 모두 이 순서를 쓴다. */

export const BASIC_PARTS = ["battery_9v", "slideSwitch", "resistor", "led", "lamp"] as const;
export const DIAGRAM_GOAL = 4;
export const TRYABLE_DANGERS = SCENARIOS.filter((s) => s.setup).map((s) => s.id);

/** 실물 제작 전 점검표. 사물에 실제 부품을 넣기 전에 스스로 확인한다. */
export const CHECK_ITEMS = [
  { id: "power-off", t: "건전지를 빼고 시작합니다" },
  { id: "polarity", t: "+극과 -극 방향을 확인했습니다" },
  { id: "resistor", t: "LED 앞에 저항을 넣었습니다" },
  { id: "bare-wire", t: "벗겨진 전선끼리 닿지 않습니다" },
  { id: "first-touch", t: "처음엔 1초만 켜고 열을 확인합니다" },
] as const;

export type FlowStep = {
  no: number;
  href: string;
  label: string;
  /** 학습(01~03) 또는 실전(04~05) */
  group: "학습" | "실전";
  desc: string;
  goal: string;
  /** 앞 단계에서 가져오는 것 → 여기서 하는 것 → 다음 단계에서 쓰이는 곳 */
  link: { from: string; here: string; to: string };
  count(p: Progress): { done: number; of: number };
};

export const STEPS: FlowStep[] = [
  {
    no: 1,
    href: "/parts",
    label: "부품 학습",
    group: "학습",
    desc: "부품의 생김새, 역할, 전기 기호 익히기",
    goal: "필수 부품 5종 살펴보기",
    link: { from: "처음 시작", here: "건전지, 스위치, 저항, 전구와 LED의 역할과 기호를 익힙니다", to: "익힌 부품을 2단계에서 전선으로 직접 연결합니다" },
    count: (p) => ({ done: BASIC_PARTS.filter((id) => p.parts.includes(id)).length, of: BASIC_PARTS.length }),
  },
  {
    no: 2,
    href: "/build",
    label: "회로도 학습하기",
    group: "학습",
    desc: "부품을 전선으로 이어 닫힌 회로 만들기",
    goal: "직접 연결한 회로로 부하 켜기",
    link: { from: "1단계에서 익힌 부품으로", here: "부품을 전선으로 이어 전류가 한 바퀴 도는 닫힌 회로를 만듭니다", to: "방금 만든 연결을 3단계에서 표준 기호 도면으로 읽습니다" },
    count: (p) => ({ done: Math.min(1, p.builds), of: 1 }),
  },
  {
    no: 3,
    href: "/learn",
    label: "도면 기호 읽기",
    group: "학습",
    desc: "표준 기호 도면을 읽고 전류 경로 확인하기",
    goal: `회로도 ${DIAGRAM_GOAL}개 완료`,
    link: { from: "2단계에서 연결한 회로를", here: "표준 전기 기호 도면으로 읽고 전류, 전압, 밝기 변화를 확인합니다", to: "실제 제품 안에서도 같은 원리로 부품이 배치됩니다. 4단계에서 확인합니다" },
    count: (p) => ({ done: Math.min(DIAGRAM_GOAL, p.diagrams.length), of: DIAGRAM_GOAL }),
  },
  {
    no: 4,
    href: "/safety",
    label: "제품 분리 및 회로 넣기",
    group: "실전",
    desc: "제품 선택, 전선 배선하기, 커버 분리와 부품 넣기",
    goal: "제품 커버를 분리하고 직접 연결한 회로를 넣기",
    link: { from: "3단계에서 읽은 도면으로", here: "고른 제품의 회로를 작업판에서 직접 연결하고, 커버를 분리해 전기 부품을 제자리에 넣습니다", to: "넣은 회로를 5단계에서 덮개로 닫고 동작을 확인합니다" },
    count: (p) => ({ done: (p.object ? 1 : 0) + (p.wired ? 1 : 0) + (p.opened ? 1 : 0) + (p.inserted ? 1 : 0), of: 4 }),
  },
  {
    no: 5,
    href: "/check",
    label: "실물 조립 완성",
    group: "실전",
    desc: "배선 정리와 덮개 결합, 동작 확인과 점검표, 장바구니",
    goal: "덮개 결합 후 동작 확인, 점검표 모두 O",
    link: { from: "4단계에서 넣은 회로를", here: "배선을 정리하고 덮개를 닫아 나사를 조인 뒤 PB1을 눌러 제품이 동작하는지 확인합니다", to: "모두 O이면 장바구니로 실물 부품을 준비합니다" },
    count: (p) => ({ done: (p.assembly ? 1 : 0) + (p.objectRan ? 1 : 0) + CHECK_ITEMS.filter((c) => p.checks.includes(c.id)).length, of: CHECK_ITEMS.length + 2 }),
  },
];

export const EXTRA = { href: "/exam", label: "실전 전기기능사", desc: "제어 접점, 시퀀스, 실무 도면 연습" };

export const isDone = (s: FlowStep, p: Progress) => {
  const c = s.count(p);
  return c.done >= c.of;
};

/** 아직 안 끝난 첫 단계. 다 끝났으면 null. */
export const nextStep = (p: Progress) => STEPS.find((s) => !isDone(s, p)) ?? null;

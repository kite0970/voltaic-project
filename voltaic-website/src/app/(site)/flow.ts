import { SCENARIOS } from "../design/circuit";
import type { Progress } from "./progress";

/** 처음 쓰는 사람이 따라가는 다섯 걸음. 메뉴·홈·페이지 위 단계 표시줄이 모두 이 순서를 쓴다. */

export const BASIC_PARTS = ["battery_9v", "slideSwitch", "resistor", "led", "lamp"] as const;
export const DIAGRAM_GOAL = 4;
export const TRYABLE_DANGERS = SCENARIOS.filter((s) => s.setup).map((s) => s.id);

/** 실물 제작 전 점검표. 사물에 실제 부품을 넣기 전에 스스로 확인한다. */
export const CHECK_ITEMS = [
  { id: "power-off", t: "건전지를 빼고 시작합니다" },
  { id: "polarity", t: "+ 와 − 방향을 확인했습니다" },
  { id: "resistor", t: "LED 앞에 저항을 넣었습니다" },
  { id: "bare-wire", t: "벗겨진 전선끼리 닿지 않습니다" },
  { id: "first-touch", t: "처음엔 1초만 켜고 열을 확인합니다" },
] as const;

export type FlowStep = {
  no: number;
  href: string;
  label: string;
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
    desc: "생김새, 쓰임, 전기 기호 알기",
    goal: "기본 부품 5가지 살펴보기",
    link: { from: "처음 시작", here: "부품 생김새와 전기 기호를 익힙니다", to: "익힌 부품을 2단계에서 직접 잇습니다" },
    count: (p) => ({ done: BASIC_PARTS.filter((id) => p.parts.includes(id)).length, of: BASIC_PARTS.length }),
  },
  {
    no: 2,
    href: "/build",
    label: "회로 연결",
    desc: "직접 놓고 이어서 켜 보기",
    goal: "직접 이은 회로로 불 켜기",
    link: { from: "1단계에서 익힌 부품으로", here: "직접 놓고 이어서 전기가 도는 길을 만듭니다", to: "이은 회로를 3단계에서 회로도로 읽습니다" },
    count: (p) => ({ done: Math.min(1, p.builds), of: 1 }),
  },
  {
    no: 3,
    href: "/learn",
    label: "회로도 읽기",
    desc: "도면 읽고 동작 보기",
    goal: `회로도 ${DIAGRAM_GOAL}개 끝내기`,
    link: { from: "2단계에서 이어 본 회로를", here: "전기 기호로 된 회로도로 읽고 해석합니다", to: "읽는 법으로 4단계에서 만들 사물 회로를 점검합니다" },
    count: (p) => ({ done: Math.min(DIAGRAM_GOAL, p.diagrams.length), of: DIAGRAM_GOAL }),
  },
  {
    no: 4,
    href: "/safety",
    label: "안전 점검",
    desc: "만들 사물 회로 안전 점검",
    goal: "사물을 골라 작업판에서 안전하게 켜 보기",
    link: { from: "3단계에서 읽은 회로도로", here: "만들 사물 회로를 켜 보며 위험한 곳을 점검합니다", to: "점검한 회로를 5단계에서 사물 안에 넣습니다" },
    count: (p) => ({ done: (p.object ? 1 : 0) + (p.objectRan ? 1 : 0), of: 2 }),
  },
  {
    no: 5,
    href: "/check",
    label: "제작 준비",
    desc: "사물 열고 부품 넣기, 마지막 확인",
    goal: "사물에 부품 넣고 점검표 모두 O",
    link: { from: "4단계에서 점검한 사물 회로를", here: "사물을 열어 회로 부품을 넣고 점검표로 마지막 확인합니다", to: "모두 O면 장바구니로 부품을 준비합니다" },
    count: (p) => ({ done: (p.assembly ? 1 : 0) + CHECK_ITEMS.filter((c) => p.checks.includes(c.id)).length, of: CHECK_ITEMS.length + 1 }),
  },
];

export const EXTRA = { href: "/exam", label: "전기기능사 실기", desc: "실기 회로 돌려 보기" };

export const isDone = (s: FlowStep, p: Progress) => {
  const c = s.count(p);
  return c.done >= c.of;
};

/** 아직 안 끝난 첫 단계. 다 끝났으면 null. */
export const nextStep = (p: Progress) => STEPS.find((s) => !isDone(s, p)) ?? null;

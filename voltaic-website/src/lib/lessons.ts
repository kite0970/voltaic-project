import type { SimulationResult } from "./circuit/simulate";
import type { AnyComponent, CircuitDoc, ComponentType } from "./circuit/types";
import { endlessLesson } from "./endless";
import { TEMPLATES, doc, part, wires } from "./templates";

/**
 * 게임형 수업. 완성 그림 보기 → 따라 만들기 → 개념 카드 → 실험 → 퀴즈.
 * 만들기·실험·퀴즈 하나하나가 "문제"이고, 풀 때마다 전기가 적립된다.
 * 새싹(왕초보)은 이상적인 배터리로 계산해 3V·0.3A처럼 딱 떨어지는 숫자만 보여준다.
 */

export type Track = "sprout" | "kid";

export interface LessonTask {
  text: string;
  /** 회로판에서 반짝여 "이걸 누르세요"라고 보여줄 부품 */
  focus?: ComponentType;
  /** 성공했을 때 칭찬 한마디 */
  praise: string;
  check(doc: CircuitDoc, result: SimulationResult): boolean;
}

export interface ConceptCard {
  title: string;
  /** 크게 보여줄 한 줄 그림 (이모지·식) */
  visual?: string;
  /** 그림 설명: 저항 = 평지(전선)와 오르막(저항) 비교 */
  diagram?: "resistance";
  body: string;
}

export interface Lesson {
  id: string;
  track: Track;
  title: string;
  emoji: string;
  /** 완성 그림을 보여줄 때 한 줄 */
  story: string;
  target(): CircuitDoc;
  /** 하단 진단 바에서 반짝일 수치 */
  quantity?: "V" | "I" | "R" | "P";
  /** 실험 중에 "전기 나눠 먹기" 막대를 보여준다 */
  showShare?: boolean;
  concept: ConceptCard[];
  /** 수업이 끝나면 "오늘 배운 것"으로 남는 한 줄 */
  summary: string;
  tasks: LessonTask[];
  quiz?: { question: string; options: { text: string; correct?: boolean; why: string }[] };
  /** 끝없는 수업으로 만들어진 수업: 새 주제인지 복습인지, 몇 번째인지 */
  endless?: { kind: "new" | "review"; seq: number; topic: string };
}

/** 왕초보가 부품을 놓을 때 보여주는 아주 쉬운 설명 */
export const EASY_TIPS: Partial<Record<ComponentType, { emoji: string; text: string }>> = {
  battery: { emoji: "🔋", text: "전기를 담아 둔 통이에요. 여기서 전기가 밀려 나가요." },
  lamp: { emoji: "💡", text: "전기를 받으면 빛이 나는 전구예요." },
  led: { emoji: "🔴", text: "전기를 조금만 먹고 반짝이는 작은 불빛이에요. 다리 방향이 있어요." },
  resistor: { emoji: "🚧", text: "전기가 지나가기 힘든 좁은 길이에요. 전기를 조금 먹고 열을 내요." },
  dcMotor: { emoji: "🌀", text: "전기를 받으면 빙글빙글 도는 모터예요." },
  ammeter: { emoji: "📏", text: "전기가 얼마나 많이 흐르는지 재는 계량기예요. 길 중간에 끼워요." },
  voltmeter: { emoji: "📐", text: "미는 힘(전압)을 재는 계량기예요." },
  slideSwitch: { emoji: "🚪", text: "전기 길을 열고 닫는 문이에요. 누르면 ON/OFF가 바뀌어요." },
  pushButton: { emoji: "🔘", text: "누르고 있는 동안만 전기 길이 이어지는 버튼이에요." },
  buzzer: { emoji: "🔔", text: "전기를 받으면 삐— 소리를 내요." },
  potentiometer: { emoji: "🎛", text: "노브를 돌려 길의 좁기를 바꾸는 저항이에요." },
  cds: { emoji: "☀️", text: "밝으면 길이 넓어지는 빛 센서예요." },
  servo: { emoji: "🦾", text: "정해진 각도로 움직이는 모터예요." },
};

/** 회로판에서 부품 이름 아래 작게 붙는 한 줄 설명 (왕초보·초보) */
export const SHORT_TIPS: Partial<Record<ComponentType, string>> = {
  battery: "전기를 밀어 보내는 통",
  lamp: "전기를 받으면 빛나요",
  led: "작은 불빛 · 방향이 있어요",
  resistor: "전기가 넘는 오르막길",
  dcMotor: "빙글빙글 돌아요",
  ammeter: "흐르는 전기 양을 재요",
  voltmeter: "미는 힘을 재요",
  slideSwitch: "눌러서 켜고 꺼요",
  pushButton: "누르는 동안만 켜져요",
  buzzer: "삐— 소리를 내요",
  potentiometer: "돌려서 세기를 바꿔요",
  cds: "밝으면 전기가 잘 흘러요",
  servo: "정해진 각도로 움직여요",
  diode: "한쪽으로만 보내요",
  fuse: "너무 많이 흐르면 끊어져요",
};

const first = (d: CircuitDoc, type: ComponentType) => d.components.find((c) => c.type === type) as AnyComponent | undefined;
const props = <T>(d: CircuitDoc, type: ComponentType) => first(d, type)?.properties as T | undefined;
const voltage = (d: CircuitDoc) => props<{ voltage: number }>(d, "battery")?.voltage;
const ohms = (d: CircuitDoc) => props<{ resistance: number }>(d, "resistor")?.resistance;
const reading = (d: CircuitDoc, r: SimulationResult, type: ComponentType) => {
  const c = first(d, type);
  return c ? r.components[c.id] : undefined;
};
const brightness = (d: CircuitDoc, r: SimulationResult, type: ComponentType) => reading(d, r, type)?.brightness ?? 0;
const speed = (d: CircuitDoc, r: SimulationResult) => reading(d, r, "dcMotor")?.speed ?? 0;
const switchOn = (d: CircuitDoc) => props<{ on: boolean }>(d, "slideSwitch")?.on;
const template = (id: string) => TEMPLATES.find((t) => t.id === id)!.build;

/** 왕초보 저항은 열을 견디는 5W 시멘트 저항 (10~50Ω에서 수 W를 먹어도 안전) */
const BIG_R = { ratedW: 5 };

export const LESSONS: Lesson[] = [
  // ── 새싹 탐험가: 개념 하나씩, 딱 떨어지는 숫자로 ──
  {
    id: "bulb",
    summary: "⚡ 전압(V) = 미는 힘. 건전지 1개 1.5V, 2개 3V. 부품마다 알맞은 전압이 있어요.",
    track: "sprout",
    title: "깜빡깜빡 전구",
    emoji: "💡",
    story: "건전지와 꼬마전구를 이으면 불이 켜져요!",
    target: () => doc([part("battery", "BT1", 17, 17, { voltage: 3 }), part("lamp", "L1", 32, 8)], wires("BT1:+ L1:1", "L1:2 BT1:-")),
    quantity: "V",
    concept: [
      { title: "⚡ 이게 전압이에요!", body: "전압은 전기를 밀어 주는 힘이에요. 숫자가 클수록 세게 밀어요." },
      {
        title: "배터리에 적힌 3V",
        body: "배터리에 쓰인 ‘3V’가 바로 전압이에요. V는 ‘볼트’라고 읽어요. 아래 ‘전압(V)’ 칸에도 똑같이 보여요.",
      },
      { title: "보통 건전지는 몇 V?", body: "리모컨에 넣는 AA 건전지 1개는 1.5V예요. 2개를 이어 붙이면 1.5 + 1.5 = 3V!" },
    ],
    tasks: [
      {
        text: "반짝이는 배터리를 누르고, 오른쪽 아래 카드에서 1.5V(건전지 1개)를 골라 보세요.",
        focus: "battery",
        praise: "꼬마전구 불이 약해졌죠? 미는 힘이 약해졌거든요.",
        check: (d) => voltage(d) === 1.5,
      },
      {
        text: "이번엔 배터리를 6V(건전지 4개)로 바꿔 세게 밀어 보세요!",
        focus: "battery",
        praise: "엄청 밝죠? 그런데 이 전구는 3V용이라 6V는 너무 세요. 오래 켜면 망가져요!",
        check: (d) => voltage(d) === 6,
      },
      {
        text: "꼬마전구에 딱 맞는 3V로 돌려 놓아요.",
        focus: "battery",
        praise: "알맞은 미는 힘이면 밝고 안전해요!",
        check: (d, r) => voltage(d) === 3 && brightness(d, r, "lamp") > 0.5,
      },
    ],
    quiz: {
      question: "보통 AA 건전지 1개는 몇 V일까요?",
      options: [
        { text: "1.5V", correct: true, why: "딩동댕! 그래서 2개를 이으면 3V가 돼요." },
        { text: "9V", why: "9V는 네모난 건전지예요. AA 건전지는 더 작아요." },
        { text: "220V", why: "220V는 집 콘센트 전압이에요. 아주 위험해서 절대 만지면 안 돼요!" },
      ],
    },
  },
  {
    id: "fan",
    summary: "🌊 전류(A) = 흐르는 양. 전류계는 길 중간에. 회로는 한 바퀴 이어져야 흘러요.",
    track: "sprout",
    title: "미니 선풍기",
    emoji: "🌀",
    story: "전류계를 끼워서 흐르는 전기를 직접 재 봐요!",
    target: () =>
      doc(
        [part("battery", "BT1", 15, 18, { voltage: 3 }), part("ammeter", "AM1", 25, 6), part("dcMotor", "M1", 37, 14)],
        wires("BT1:+ AM1:+", "AM1:- M1:+", "M1:- BT1:-"),
      ),
    quantity: "I",
    concept: [
      { title: "🌊 이게 전류예요!", body: "전류는 전선 속을 흐르는 전기의 양이에요. 물이 흐르는 것처럼요." },
      { title: "전류계를 보세요", body: "전류계 화면의 숫자가 지금 흐르는 전류예요. 단위는 A(암페어)예요." },
      { title: "꼭 한 바퀴!", body: "전기는 배터리 + 에서 나와 한 바퀴 돌아 − 로 돌아와야 흘러요. 한 곳만 끊겨도 멈춰요." },
    ],
    tasks: [
      {
        text: "반짝이는 배터리를 누르고 6V로 바꿔 보세요. 전류계 숫자를 잘 보세요!",
        focus: "battery",
        praise: "0.15A → 0.3A! 미는 힘이 두 배라 흐르는 양도 두 배가 됐어요.",
        check: (d, r) => voltage(d) === 6 && speed(d, r) > 0.5,
      },
      {
        text: "전선 하나를 눌러 고르고 Delete 키로 끊어 보세요.",
        praise: "전류가 0이 됐어요! 길이 끊기면 전기는 못 흘러요.",
        check: (d, r) => !!first(d, "ammeter") && d.wires.length < 3 && Math.abs(reading(d, r, "ammeter")?.current ?? 0) < 1e-4,
      },
      {
        text: "깜빡이는 회색 선을 따라 다시 이어서 선풍기를 돌려요.",
        praise: "한 바퀴가 다시 이어져서 돌아가요!",
        check: (d, r) => speed(d, r) > 0.3,
      },
    ],
    quiz: {
      question: "전기가 흐르려면 길이 어떻게 되어야 할까요?",
      options: [
        { text: "한 바퀴 빙 둘러 이어져야 해요", correct: true, why: "맞아요! 이렇게 한 바퀴 이어진 길을 ‘회로’라고 해요." },
        { text: "배터리 + 쪽만 이으면 돼요", why: "− 쪽으로 돌아오는 길이 없으면 전기가 흐르지 않아요." },
        { text: "전선이 길수록 잘 흘러요", why: "길이보다 끊긴 곳 없이 한 바퀴 이어지는 게 중요해요." },
      ],
    },
  },
  {
    id: "microwave",
    summary: "🚧 저항(Ω) = 좁은 길. 클수록 전류가 줄고, 저항은 전기를 열로 먹어요.",
    track: "sprout",
    title: "전자레인지 속 불빛",
    emoji: "🍿",
    story: "좁은 길(저항)이 전기를 막고 먹는 모습을 봐요!",
    target: () =>
      doc(
        [
          part("battery", "BT1", 16, 18, { voltage: 6 }),
          part("resistor", "R1", 27, 9, { resistance: 10, ...BIG_R }),
          part("lamp", "L1", 39, 7),
        ],
        wires("BT1:+ R1:1", "R1:2 L1:1", "L1:2 BT1:-"),
      ),
    quantity: "R",
    showShare: true,
    concept: [
      {
        title: "🚧 이게 저항이에요!",
        body: "전선은 평평한 길이라 전기가 쉽게 지나가요. 저항은 오르막길이라 전기가 힘들게 넘어가요. 그래서 덜 흘러요.",
        diagram: "resistance",
      },
      { title: "전구를 지켜요", body: "전기가 한꺼번에 많이 흐르면 부품이 망가져요. 저항이 막아서 알맞게 흐르게 해 줘요." },
      { title: "숫자가 클수록 높은 오르막", body: "저항의 단위는 Ω(옴)이에요. 숫자가 클수록 오르막이 높아서 전기가 더 조금 흘러요." },
    ],
    tasks: [
      {
        text: "반짝이는 저항을 누르고, 오른쪽 아래 카드에서 20Ω을 골라 오르막을 높여 보세요.",
        focus: "resistor",
        praise: "꼬마전구 불이 약해졌죠? 오르막이 높아져 전류가 0.3A → 0.2A로 줄었어요.",
        check: (d) => ohms(d) === 20,
      },
      {
        text: "더 높게! 저항을 50Ω으로 바꿔 보세요.",
        focus: "resistor",
        praise: "꼬마전구가 거의 꺼졌어요. 전기가 오르막을 넘느라 힘을 다 써 버렸어요 🔥",
        check: (d) => ohms(d) === 50,
      },
      {
        text: "다시 저항을 10Ω으로 낮춰서 꼬마전구를 환하게!",
        focus: "resistor",
        praise: "오르막이 낮아지니 전기가 다시 많이 흘러요!",
        check: (d, r) => ohms(d) === 10 && brightness(d, r, "lamp") > 0.5,
      },
    ],
    quiz: {
      question: "저항값을 크게(오르막을 높게) 하면 꼬마전구는?",
      options: [
        { text: "불이 약해져요", correct: true, why: "정답! 오르막이 높아지면 전기가 덜 흘러요." },
        { text: "불이 세져요", why: "반대예요. 오르막이 낮을수록(저항이 작을수록) 불이 세져요." },
        { text: "색이 바뀌어요", why: "색은 그대로예요. 저항은 흐르는 양을 바꿔요." },
      ],
    },
  },
  {
    id: "fridge",
    summary: "🚪 스위치 = 전기 길의 문. ON은 닫힌 회로, OFF는 열린 회로.",
    track: "sprout",
    title: "냉장고 문 불빛",
    emoji: "🧊",
    story: "문을 열면 켜지고 닫으면 꺼지는 불을 만들어요!",
    target: () =>
      doc(
        [part("battery", "BT1", 16, 18, { voltage: 3 }), part("slideSwitch", "SW1", 27, 9), part("lamp", "L1", 39, 7)],
        wires("BT1:+ SW1:1", "SW1:2 L1:1", "L1:2 BT1:-"),
      ),
    concept: [
      { title: "🚪 스위치는 전기 길의 문", body: "ON이면 길이 이어져 전기가 흘러요. OFF면 길이 끊겨 전기가 멈춰요." },
      { title: "냉장고 문 불빛의 비밀", body: "냉장고 문을 열면 안쪽 불이 켜지죠? 문틈에 숨은 스위치 덕분이에요." },
    ],
    tasks: [
      {
        text: "반짝이는 스위치를 눌러 OFF로 만들어 보세요. (냉장고 문 닫기)",
        focus: "slideSwitch",
        praise: "꼬마전구가 꺼졌어요. 길이 끊겼거든요!",
        check: (d) => switchOn(d) === false,
      },
      {
        text: "스위치를 다시 눌러 ON! (냉장고 문 열기)",
        focus: "slideSwitch",
        praise: "길이 이어져서 다시 켜졌어요!",
        check: (d, r) => switchOn(d) === true && brightness(d, r, "lamp") > 0.3,
      },
    ],
    quiz: {
      question: "스위치가 OFF일 때 전기는 어떻게 될까요?",
      options: [
        { text: "길이 끊겨서 멈춰요", correct: true, why: "맞아요! 그래서 OFF면 불이 꺼져요." },
        { text: "더 세게 흘러요", why: "OFF는 길을 끊는 거라 전기가 지나갈 수 없어요." },
        { text: "반대로 흘러요", why: "방향이 바뀌는 게 아니라 아예 멈춰요." },
      ],
    },
  },
  {
    id: "aircon",
    summary: "💪 전력(W) = 1초에 먹는 전기 = 전압 × 전류. 6V × 0.3A = 1.8W.",
    track: "sprout",
    title: "에어컨 바람",
    emoji: "❄️",
    story: "선풍기가 전기를 얼마나 먹는지(전력) 재 봐요!",
    target: () => doc([part("battery", "BT1", 16, 18, { voltage: 6 }), part("dcMotor", "M1", 34, 12)], wires("BT1:+ M1:+", "M1:- BT1:-")),
    quantity: "P",
    showShare: true,
    concept: [
      { title: "💪 이게 전력이에요!", body: "전력은 전기가 일하는 힘이에요. 전압 × 전류로 구해요. 단위는 W(와트)예요." },
      { title: "우리 선풍기는 약 2W", body: "아래 ‘소비전력(P)’ 칸을 보세요. 6V 선풍기는 2W가 안 되는 힘으로 돌아가요." },
      { title: "진짜 에어컨은 1,500W!", body: "에어컨은 우리 선풍기보다 800배 넘게 힘을 써요. 그래서 여름에 전기요금이 많이 나와요." },
    ],
    tasks: [
      {
        text: "반짝이는 배터리를 누르고 3V로 낮춰 보세요. 선풍기가 먹는 양(W)이 어떻게 될까요?",
        focus: "battery",
        praise: "3V × 0.15A = 0.45W! 미는 힘도 흐르는 양도 반이라 먹는 양은 4분의 1이에요.",
        check: (d) => voltage(d) === 3,
      },
      {
        text: "배터리를 다시 6V로 올려 1.8W로 힘차게 돌려요.",
        focus: "battery",
        praise: "많이 먹으니 바람도 세졌어요!",
        check: (d, r) => voltage(d) === 6 && speed(d, r) > 0.5,
      },
    ],
    quiz: {
      question: "전력(W)은 어떻게 구할까요?",
      options: [
        { text: "전압 × 전류", correct: true, why: "정답! P = V × I. 이걸로 새싹 과정 끝!" },
        { text: "전압 + 전류", why: "더하는 게 아니라 곱해요." },
        { text: "전류 ÷ 전압", why: "나누면 전혀 다른 값이 돼요. 곱해야 해요." },
      ],
    },
  },

  // ── 꼬마 발명가: 생활 속 물건 따라 만들기 + 부품 알아보기 ──
  {
    id: "kid-flashlight",
    summary: "🔦 LED는 저항과 함께, 스위치는 직렬로 넣어요.",
    track: "kid",
    title: "손전등",
    emoji: "🔦",
    story: "스위치로 켜고 끄는 손전등을 만들어요!",
    target: template("flashlight"),
    concept: [{ title: "💡 알아 두기", body: "LED는 저항과 꼭 함께 써요. 스위치는 전기 길을 열고 닫는 문이에요." }],
    tasks: [
      {
        text: "반짝이는 스위치를 눌러 손전등을 꺼 보세요.",
        focus: "slideSwitch",
        praise: "딸깍! 꺼졌어요.",
        check: (d) => switchOn(d) === false,
      },
      {
        text: "스위치를 다시 켜서 비춰 보세요.",
        focus: "slideSwitch",
        praise: "손전등 완성!",
        check: (d, r) => switchOn(d) === true && brightness(d, r, "led") > 0.3,
      },
    ],
  },
  {
    id: "kid-resistor",
    summary: "🚧 색 띠 노랑·보라·갈색 = 470Ω. 저항값 = (전원 − LED 전압) ÷ 전류.",
    track: "kid",
    title: "LED 지킴이, 저항 부품",
    emoji: "🚧",
    story: "저항 부품의 색 띠를 읽고 LED를 지켜요!",
    target: () =>
      doc(
        [part("battery", "BT1", 12, 18, { voltage: 9 }), part("resistor", "R1", 23, 10, { resistance: 470 }), part("led", "LED1", 35, 10)],
        wires("BT1:+ R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
      ),
    quantity: "R",
    concept: [
      {
        title: "저항 부품의 생김새",
        visual: "🟨🟪🟫 = 4·7·×10 = 470Ω",
        body: "몸통의 색 띠가 저항값이에요. 노랑(4)·보라(7)·갈색(×10) → 470Ω. 마지막 금색 띠는 오차(±5%)예요.",
      },
      { title: "왜 LED에 저항을 달까요?", body: "LED는 전기를 조금만 먹어야 해요. 저항이 넘치는 전기를 열로 먹어서 LED를 지켜 줘요." },
      {
        title: "값 고르는 법",
        visual: "(9V − 2V) ÷ 0.015A ≈ 470Ω",
        body: "남는 전압을 원하는 전류로 나누면 돼요. 9V 건전지 + 빨간 LED에는 470Ω이 알맞아요.",
      },
    ],
    tasks: [
      {
        text: "반짝이는 저항을 누르고 슬라이더로 1kΩ 이상으로 올려 보세요. 색 띠도 바뀌어요!",
        focus: "resistor",
        praise: "갈색·검정·빨강(1kΩ)으로 바뀌고 LED 불이 약해졌어요.",
        check: (d) => (ohms(d) ?? 0) >= 1000,
      },
      {
        text: "저항을 다시 470Ω으로 맞춰 보세요.",
        focus: "resistor",
        praise: "노랑·보라·갈색, 470Ω! LED가 알맞게 빛나요.",
        check: (d) => ohms(d) === 470,
      },
    ],
  },
  {
    id: "kid-series",
    track: "kid",
    title: "직렬 전구 두 개",
    emoji: "🔗",
    summary: "🔗 직렬 = 한 줄로 잇기. 전압을 나눠 갖고, 하나가 끊기면 모두 꺼져요.",
    story: "전구 두 개를 한 줄로(직렬) 이어 봐요!",
    target: () =>
      doc(
        [part("battery", "BT1", 10, 18, { voltage: 6 }), part("lamp", "L1", 20, 6), part("lamp", "L2", 32, 6)],
        wires("BT1:+ L1:1", "L1:2 L2:1", "L2:2 BT1:-"),
      ),
    concept: [
      {
        title: "🔗 직렬은 한 줄",
        visual: "🔋 ➜ 💡 ➜ 💡 ➜ 🔋",
        body: "전기가 지나가는 길이 하나뿐이에요. 6V를 두 전구가 3V씩 나눠 가져요.",
      },
      { title: "하나가 끊기면?", body: "길이 하나라서 전구 하나가 빠지면 둘 다 꺼져요. 옛날 크리스마스 전구가 그랬어요." },
    ],
    tasks: [
      {
        text: "반짝이는 꼬마전구 하나를 눌러 고르고 Delete 키로 빼 보세요.",
        focus: "lamp",
        praise: "남은 꼬마전구도 꺼졌죠? 직렬은 길이 하나라서 그래요.",
        check: (d, r) => d.components.filter((c) => c.type === "lamp").length === 1 && brightness(d, r, "lamp") < 0.05,
      },
      {
        text: "꼬마전구를 다시 놓고 깜빡이는 회색 선을 따라 이어 보세요.",
        praise: "다시 한 줄로 이어져서 둘 다 켜졌어요!",
        check: (d, r) =>
          d.components.filter((c) => c.type === "lamp").every((c) => (r.components[c.id]?.brightness ?? 0) > 0.5) &&
          d.components.filter((c) => c.type === "lamp").length === 2,
      },
    ],
  },
  {
    id: "kid-parallel",
    track: "kid",
    title: "병렬 전구 두 개",
    emoji: "🔀",
    summary: "🔀 병렬 = 나란히 잇기. 각자 전원 전압을 그대로 받고, 하나가 꺼져도 나머지는 켜져요.",
    story: "전구 두 개를 나란히(병렬) 이어 봐요!",
    target: () =>
      doc(
        [part("battery", "BT1", 10, 18, { voltage: 3 }), part("lamp", "L1", 24, 4), part("lamp", "L2", 24, 12)],
        wires("BT1:+ L1:1", "L1:2 BT1:-", "BT1:+ L2:1", "L2:2 BT1:-"),
      ),
    concept: [
      {
        title: "🔀 병렬은 나란히",
        visual: "🔋 ⇉ 💡 + 💡",
        body: "길이 두 갈래예요. 두 전구가 모두 3V를 그대로 받아서 하나일 때만큼 밝아요.",
      },
      { title: "우리 집 전등은 병렬", body: "거실 불을 꺼도 방 불은 켜져 있죠? 집 안 전기는 모두 병렬로 이어져 있어요." },
    ],
    tasks: [
      {
        text: "반짝이는 꼬마전구 하나를 눌러 고르고 Delete 키로 빼 보세요.",
        focus: "lamp",
        praise: "남은 꼬마전구는 그대로 켜져 있어요! 병렬은 길이 따로따로예요.",
        check: (d, r) => d.components.filter((c) => c.type === "lamp").length === 1 && brightness(d, r, "lamp") > 0.5,
      },
      {
        text: "꼬마전구를 다시 놓고 회색 선을 따라 이어 보세요.",
        praise: "두 전구 모두 환해요. 배터리는 두 배로 일하고 있어요 (0.6A)!",
        check: (d, r) => d.components.filter((c) => c.type === "lamp" && (r.components[c.id]?.brightness ?? 0) > 0.5).length === 2,
      },
    ],
  },
  {
    id: "kid-fan",
    summary: "🌀 DC 모터는 3~6V. 전압이 높을수록 빨리 돌아요.",
    track: "kid",
    title: "미니 선풍기",
    emoji: "🌀",
    story: "모터를 돌려 바람을 만들어요!",
    target: template("fan"),
    concept: [{ title: "🌀 알아 두기", body: "DC 모터는 3~6V에서 돌아요. 전압이 높을수록 빨리 돌아요." }],
    tasks: [
      {
        text: "반짝이는 배터리를 3V로 바꿔서 약풍으로 만들어 보세요.",
        focus: "battery",
        praise: "천천히 돌아요. 약풍 완성!",
        check: (d, r) => voltage(d) === 3 && speed(d, r) > 0.2,
      },
    ],
  },
  {
    id: "kid-doorbell",
    summary: "🔔 푸시 버튼은 누르는 동안만 이어져요.",
    track: "kid",
    title: "초인종",
    emoji: "🔔",
    story: "누르는 동안 삐— 울리는 초인종을 만들어요!",
    target: template("doorbell"),
    concept: [{ title: "🔔 알아 두기", body: "푸시 버튼은 누르고 있는 동안만 길이 이어져요. 손을 떼면 다시 끊겨요." }],
    tasks: [
      {
        text: "반짝이는 버튼의 빨간 부분을 꾹 누르고 있어 보세요.",
        focus: "pushButton",
        praise: "딩동! 초인종이 울렸어요.",
        check: (d, r) => !!reading(d, r, "buzzer")?.sounding,
      },
    ],
  },
  {
    id: "kid-moodlight",
    summary: "🌙 가변저항 노브로 저항값을 바꿔 밝기를 조절해요.",
    track: "kid",
    title: "밝기 조절 무드등",
    emoji: "🌙",
    story: "노브를 돌려 밝기를 바꾸는 무드등을 만들어요!",
    target: template("moodlight"),
    concept: [{ title: "🌙 알아 두기", body: "가변저항은 노브로 저항을 바꾸는 부품이에요. 저항이 크면 불이 약하고, 작으면 세져요." }],
    tasks: [
      {
        text: "반짝이는 가변저항을 누르고 노브를 끝까지 돌려 보세요.",
        focus: "potentiometer",
        praise: "불 세기가 바뀌었죠? 무드등 완성!",
        check: (d) => {
          const wiper = props<{ wiper: number }>(d, "potentiometer")?.wiper ?? 0.5;
          return wiper <= 0.1 || wiper >= 0.9;
        },
      },
    ],
  },
  {
    id: "kid-sunlight",
    summary: "☀️ CDS는 밝을수록 저항이 작아져요.",
    track: "kid",
    title: "햇빛 감지등",
    emoji: "☀️",
    story: "밝은 곳에서 더 환해지는 신기한 등을 만들어요!",
    target: () =>
      doc(
        [
          part("battery", "BT1", 12, 18, { voltage: 9 }),
          part("cds", "LDR1", 23, 10, { light: 100 }),
          part("led", "LED1", 35, 10, { color: "yellow" }),
        ],
        wires("BT1:+ LDR1:1", "LDR1:2 LED1:A", "LED1:K BT1:-"),
      ),
    concept: [{ title: "☀️ 알아 두기", body: "CDS 광센서는 밝을수록 저항이 작아져요. 그래서 밝으면 전기가 잘 흘러요." }],
    tasks: [
      {
        text: "반짝이는 CDS 광센서를 누르고 주변 밝기를 어둡게 내려 보세요.",
        focus: "cds",
        praise: "어두워지니 LED 불도 약해졌어요!",
        check: (d) => (props<{ light: number }>(d, "cds")?.light ?? 100) <= 30,
      },
    ],
  },
  {
    id: "kid-feeder",
    summary: "🐟 서보는 6V에서 정해진 각도로 움직여요.",
    track: "kid",
    title: "고양이 급식기",
    emoji: "🐟",
    story: "서보 모터로 급식기 뚜껑을 열어요!",
    target: template("feeder"),
    concept: [{ title: "🐟 알아 두기", body: "서보 모터는 정해진 각도로 움직여요. 6V 전원이 딱 알맞아요." }],
    tasks: [
      {
        text: "반짝이는 서보 모터를 누르고 각도를 0° 쪽으로 돌려 뚜껑을 열어 보세요.",
        focus: "servo",
        praise: "냠냠! 뚜껑이 열렸어요.",
        check: (d) => (props<{ angle: number }>(d, "servo")?.angle ?? 90) <= 30,
      },
    ],
  },
];

export const lessonsOf = (track: Track) => LESSONS.filter((l) => l.track === track);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id) ?? endlessLesson(id);
export const lessonKey = (l: Lesson) => `${l.track}:${l.id}`;

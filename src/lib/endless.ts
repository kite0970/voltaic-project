import type { SimulationResult } from "./circuit/simulate";
import type { AnyComponent, BatteryVoltage, CircuitDoc, ComponentType } from "./circuit/types";
import type { Lesson, Track } from "./lessons";
import { TEMPLATES, doc, part, wires } from "./templates";

/**
 * 끝없는 수업. 정해진 수업을 다 끝내면 주제·숫자·물건을 바꾼 수업이 묶음으로 나온다.
 * "다른 문제 더 풀기"를 누르면 덜 배운 주제(안 배운 주제가 가장 먼저)로 새 묶음을 만든다.
 * 이미 배운 주제는 개념 카드를 한 장으로 줄여 바로 실험한다.
 * 수업 id(`gen-주제-번호`)만 있으면 언제든 같은 수업을 다시 만들 수 있다.
 */

type Kind = "new" | "review";

interface Topic {
  id: string;
  track: Track;
  /** 지도에 보여줄 주제 이름 */
  name: string;
  /** 이 주제를 가르치는 정해진 수업 (끝냈으면 이미 한 번 배운 것으로 친다) */
  learnedBy?: string;
  summary: string;
  make(rng: Rng, kind: Kind): Omit<Lesson, "id" | "track" | "summary" | "endless">;
}

// ── 작은 도구들 ──

type Rng = { pick<T>(items: readonly T[]): T; chance(p: number): boolean };

function rngOf(seed: number): Rng {
  let s = seed >>> 0 || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { pick: (items) => items[Math.floor(next() * items.length)], chance: (p) => next() < p };
}

const hash = (text: string) => [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const num = (n: number) => String(Number(n.toPrecision(3)));

const first = (d: CircuitDoc, type: ComponentType) => d.components.find((c) => c.type === type) as AnyComponent | undefined;
const props = <T>(d: CircuitDoc, type: ComponentType) => first(d, type)?.properties as T | undefined;
const voltage = (d: CircuitDoc) => props<{ voltage: number }>(d, "battery")?.voltage;
const ohms = (d: CircuitDoc) => props<{ resistance: number }>(d, "resistor")?.resistance;
const switchOn = (d: CircuitDoc) => props<{ on: boolean }>(d, "slideSwitch")?.on;
const reading = (d: CircuitDoc, r: SimulationResult, type: ComponentType) => {
  const c = first(d, type);
  return c ? r.components[c.id] : undefined;
};
const battery = (x: number, y: number, v: number) => part("battery", "BT1", x, y, { voltage: v as BatteryVoltage });
const lamps = (d: CircuitDoc) => d.components.filter((c) => c.type === "lamp");

/** 쓰는 물건: 회로판 부품과 "켜졌다"를 알아보는 방법 */
interface Device {
  type: "lamp" | "dcMotor" | "buzzer";
  id: string;
  /** 알맞은 배터리 전압 */
  volts: number;
  on(d: CircuitDoc, r: SimulationResult): boolean;
  word: string;
}
const LAMP_DEV: Device = { type: "lamp", id: "L1", volts: 3, word: "불이 켜져요", on: (d, r) => (reading(d, r, "lamp")?.brightness ?? 0) > 0.3 };
const MOTOR_DEV: Device = { type: "dcMotor", id: "M1", volts: 6, word: "빙글빙글 돌아요", on: (d, r) => (reading(d, r, "dcMotor")?.speed ?? 0) > 0.3 };
const BUZZER_DEV: Device = { type: "buzzer", id: "BZ1", volts: 6, word: "삐— 울려요", on: (d, r) => !!reading(d, r, "buzzer")?.sounding };
const pin = (dev: Device, side: 1 | 2) => `${dev.id}:${dev.type === "lamp" ? side : side === 1 ? "+" : "-"}`;

/** 물건 이야기: 같은 회로도 다른 물건으로 만나면 새로워요 */
const STORIES: Record<Device["type"], { title: string; emoji: string }[]> = {
  lamp: [
    { title: "캠핑 랜턴", emoji: "🏕️" },
    { title: "책상 스탠드", emoji: "📚" },
    { title: "자동차 실내등", emoji: "🚗" },
    { title: "현관 센서등", emoji: "🚪" },
    { title: "크리스마스 별", emoji: "⭐" },
    { title: "어항 불빛", emoji: "🐠" },
  ],
  dcMotor: [
    { title: "장난감 자동차", emoji: "🚙" },
    { title: "손 선풍기", emoji: "🌬️" },
    { title: "회전 진열대", emoji: "🎠" },
    { title: "믹서기", emoji: "🥤" },
    { title: "전동 칫솔", emoji: "🪥" },
  ],
  buzzer: [
    { title: "알람 시계", emoji: "⏰" },
    { title: "전자레인지 땡!", emoji: "🍿" },
    { title: "세탁기 끝 알림", emoji: "🧺" },
    { title: "자전거 벨", emoji: "🚲" },
  ],
};

/** 정답 하나 + 오답들 (같은 값은 빼고) */
function quiz(question: string, correct: string, why: string, wrong: [string, string][]): Lesson["quiz"] {
  const seen = new Set([correct]);
  const options = [{ text: correct, correct: true, why }];
  for (const [text, w] of wrong) {
    if (seen.has(text) || options.length >= 3) continue;
    seen.add(text);
    options.push({ text, correct: false, why: w });
  }
  return { question, options };
}

const recap = (title: string, body: string) => [{ title: `🔁 다시 보기: ${title}`, body }];

// ── 새싹 주제 ──

const SPROUT: Topic[] = [
  {
    id: "button",
    track: "sprout",
    name: "누름 버튼",
    summary: "🔘 누름 버튼 = 누르는 동안만 이어지는 문. 손을 떼면 끊겨요.",
    make(rng, kind) {
      const dev = rng.pick([LAMP_DEV, BUZZER_DEV]);
      const s = rng.pick(
        dev.type === "lamp"
          ? [{ title: "손전등 버튼", emoji: "🔦" }, { title: "엘리베이터 버튼 불", emoji: "🛗" }, { title: "게임기 버튼 불빛", emoji: "🎮" }]
          : [{ title: "딩동 초인종", emoji: "🛎️" }, { title: "퀴즈 대회 부저", emoji: "🙋" }, { title: "버스 하차 벨", emoji: "🚌" }],
      );
      return {
        title: s.title,
        emoji: s.emoji,
        story: `누르는 동안만 ${dev.word}!`,
        target: () =>
          doc(
            [battery(16, 18, dev.volts), part("pushButton", "SW1", 27, 9), part(dev.type, dev.id, 39, 9)],
            wires("BT1:+ SW1:1", `SW1:2 ${pin(dev, 1)}`, `${pin(dev, 2)} BT1:-`),
          ),
        concept:
          kind === "review"
            ? recap("누름 버튼", "누르고 있는 동안만 길이 이어져요. 손을 떼면 다시 끊겨요.")
            : [
                { title: "🔘 이게 누름 버튼이에요!", body: "누르고 있는 동안만 전기 길이 이어져요. 손을 떼면 길이 끊겨요." },
                { title: "어디에 쓸까요?", body: "초인종, 엘리베이터 버튼, 게임기 버튼이 모두 누름 버튼이에요." },
              ],
        tasks: [
          {
            text: "반짝이는 버튼의 빨간 부분을 꾹 누르고 있어 보세요.",
            focus: "pushButton",
            praise: `누르는 동안 ${dev.word}! 손을 떼면 멈춰요.`,
            check: (d, r) => dev.on(d, r),
          },
        ],
        quiz: quiz("누름 버튼에서 손을 떼면 어떻게 될까요?", "길이 끊겨서 멈춰요", "맞아요! 누르는 동안만 이어져요.", [
          ["계속 켜져 있어요", "그건 딸깍 스위치예요. 누름 버튼은 손을 떼면 끊겨요."],
          ["더 세게 켜져요", "손을 떼면 길이 끊겨서 전기가 못 흘러요."],
        ]),
      };
    },
  },
  {
    id: "buzzer",
    track: "sprout",
    name: "삐— 부저",
    summary: "🔔 부저는 미는 힘(전압)이 조금은 있어야 울려요. 1.5V로는 조용해요.",
    make(rng, kind) {
      const s = rng.pick(STORIES.buzzer);
      const start = rng.pick([3, 6]);
      return {
        title: s.title,
        emoji: s.emoji,
        story: "삐— 소리를 내는 부저를 울려 봐요!",
        quantity: "V",
        target: () => doc([battery(16, 18, start), part("buzzer", "BZ1", 33, 10)], wires("BT1:+ BZ1:+", "BZ1:- BT1:-")),
        concept:
          kind === "review"
            ? recap("부저", "부저는 + 를 배터리 + 쪽에 이어요. 미는 힘이 너무 약하면 울리지 않아요.")
            : [
                { title: "🔔 이게 부저예요!", body: "전기를 받으면 삐— 소리를 내요. 다리에 + 와 − 가 정해져 있어요." },
                { title: "힘이 조금은 있어야 해요", body: "부저는 미는 힘이 너무 약하면 소리를 못 내요. 1.5V로는 조용해요!" },
              ],
        tasks: [
          {
            text: "반짝이는 배터리를 누르고 1.5V(건전지 1개)로 바꿔 보세요. 소리가 날까요?",
            focus: "battery",
            praise: "조용해졌어요! 1.5V는 부저를 울리기엔 힘이 약해요.",
            check: (d, r) => voltage(d) === 1.5 && !reading(d, r, "buzzer")?.sounding,
          },
          {
            text: `다시 ${start}V로 올려서 삐— 울려 보세요.`,
            focus: "battery",
            praise: "삐—! 힘이 충분하니 울려요.",
            check: (d, r) => voltage(d) === start && !!reading(d, r, "buzzer")?.sounding,
          },
        ],
        quiz: quiz("부저가 안 울려요. 무엇을 먼저 볼까요?", "배터리 전압이 너무 약한지", "정답! 힘이 약하면 부저가 조용해요.", [
          ["부저 색깔", "색은 소리와 상관없어요."],
          ["전선 길이", "길이보다 전압과 한 바퀴 연결이 중요해요."],
        ]),
      };
    },
  },
  {
    id: "two-lamps",
    track: "sprout",
    name: "꼬마전구 두 개",
    summary: "🔗 꼬마전구 두 개를 한 줄로 이으면 미는 힘을 반씩 나눠 가져요.",
    make(rng, kind) {
      const s = rng.pick([{ title: "반짝이 전구 줄", emoji: "🎄" }, { title: "쌍둥이 랜턴", emoji: "🏮" }, { title: "무대 조명", emoji: "🎭" }]);
      return {
        title: s.title,
        emoji: s.emoji,
        story: "꼬마전구 두 개를 한 줄로 이어 봐요!",
        quantity: "V",
        showShare: true,
        target: () =>
          doc(
            [battery(16, 18, 6), part("lamp", "L1", 27, 7), part("lamp", "L2", 39, 7)],
            wires("BT1:+ L1:1", "L1:2 L2:1", "L2:2 BT1:-"),
          ),
        concept:
          kind === "review"
            ? recap("꼬마전구 두 개", "한 줄로 이으면 6V를 두 꼬마전구가 3V씩 나눠 가져요.")
            : [
                { title: "🔗 한 줄로 이었어요", visual: "🔋 ➜ 💡 ➜ 💡 ➜ 🔋", body: "전기가 꼬마전구 두 개를 차례로 지나가요." },
                { title: "반씩 나눠요", body: "6V를 두 꼬마전구가 3V씩 나눠 가져요. 그래서 둘 다 알맞게 밝아요." },
              ],
        tasks: [
          {
            text: "반짝이는 배터리를 누르고 3V로 낮춰 보세요. 둘 다 어떻게 될까요?",
            focus: "battery",
            praise: "둘 다 어두워졌죠? 3V를 반씩, 1.5V씩만 받았거든요.",
            check: (d) => voltage(d) === 3 && lamps(d).length === 2,
          },
          {
            text: "다시 6V로 올려 둘 다 환하게!",
            focus: "battery",
            praise: "3V씩 받아서 둘 다 환해요!",
            check: (d, r) => voltage(d) === 6 && lamps(d).every((c) => (r.components[c.id]?.brightness ?? 0) > 0.5),
          },
        ],
        quiz: quiz("6V 배터리에 꼬마전구 2개를 한 줄로 이으면, 하나는 몇 V를 받을까요?", "3V", "정답! 6V를 반씩 나눠요.", [
          ["6V", "한 줄이면 나눠 가져요. 둘이니까 반이에요."],
          ["12V", "배터리보다 많이 받을 수는 없어요."],
        ]),
      };
    },
  },
  {
    id: "volt",
    track: "sprout",
    name: "전압",
    learnedBy: "bulb",
    summary: "⚡ 전압(V) = 미는 힘. 건전지 1개 1.5V, 2개 3V. 부품마다 알맞은 전압이 있어요.",
    make(rng, kind) {
      const dev = rng.pick([LAMP_DEV, MOTOR_DEV]);
      const s = rng.pick(STORIES[dev.type]);
      const lower = dev.type === "lamp" ? 1.5 : 3;
      const n = rng.pick([1, 2, 4, 6]);
      return {
        title: s.title,
        emoji: s.emoji,
        story: `미는 힘(전압)을 바꾸면 ${CHANGE[dev.type]}`,
        quantity: "V",
        target: () => doc([battery(16, 18, dev.volts), part(dev.type, dev.id, 33, 10)], wires(`BT1:+ ${pin(dev, 1)}`, `${pin(dev, 2)} BT1:-`)),
        concept:
          kind === "review"
            ? recap("전압", "전압은 전기를 밀어 주는 힘이에요. 숫자가 클수록 세게 밀어요.")
            : [
                { title: "⚡ 전압은 미는 힘", body: "배터리에 쓰인 V(볼트)가 전압이에요. 숫자가 클수록 세게 밀어요." },
                { title: "알맞은 힘이 있어요", body: `이 ${s.title}에는 ${dev.volts}V가 딱 맞아요. 너무 세면 망가지고, 너무 약하면 힘이 없어요.` },
              ],
        tasks: [
          {
            text: `반짝이는 배터리를 누르고 ${lower}V로 낮춰 보세요.`,
            focus: "battery",
            praise: "힘이 약해졌죠? 미는 힘이 줄었거든요.",
            check: (d) => voltage(d) === lower,
          },
          {
            text: `딱 맞는 ${dev.volts}V로 돌려 놓아요.`,
            focus: "battery",
            praise: `${dev.word}! 알맞은 힘이면 잘 일해요.`,
            check: (d, r) => voltage(d) === dev.volts && dev.on(d, r),
          },
        ],
        quiz: quiz(`AA 건전지 ${n}개를 한 줄로 이으면 몇 V일까요?`, `${num(1.5 * n)}V`, `정답! 1.5V × ${n} = ${num(1.5 * n)}V.`, [
          [`${num(1.5 * n + 1.5)}V`, "건전지 하나에 1.5V씩 더해져요. 다시 세어 볼까요?"],
          [`${n}V`, "건전지 하나는 1V가 아니라 1.5V예요."],
          [`${num(1.5 * Math.max(1, n - 1))}V`, "건전지 하나에 1.5V씩, 개수만큼 더해요."],
        ]),
      };
    },
  },
  {
    id: "amp",
    track: "sprout",
    name: "전류",
    learnedBy: "fan",
    summary: "🌊 전류(A) = 흐르는 양. 전류계는 길 중간에. 회로는 한 바퀴 이어져야 흘러요.",
    make(rng, kind) {
      const dev = rng.pick([LAMP_DEV, MOTOR_DEV]);
      const s = rng.pick(STORIES[dev.type]);
      // 꼬마전구 10Ω, 모터 20Ω: 딱 떨어지는 전류
      const [from, to] = dev.type === "lamp" ? [3, 1.5] : [3, 6];
      const r = dev.type === "lamp" ? 10 : 20;
      return {
        title: s.title,
        emoji: s.emoji,
        story: "전류계로 흐르는 전기의 양을 재 봐요!",
        quantity: "I",
        target: () =>
          doc(
            [battery(15, 18, from), part("ammeter", "AM1", 25, 6), part(dev.type, dev.id, 37, 13)],
            wires("BT1:+ AM1:+", `AM1:- ${pin(dev, 1)}`, `${pin(dev, 2)} BT1:-`),
          ),
        concept:
          kind === "review"
            ? recap("전류", "전류는 흐르는 전기의 양이에요. 전류계를 길 중간에 끼워 재요.")
            : [
                { title: "🌊 전류는 흐르는 양", body: "전선 속을 흐르는 전기의 양이에요. 단위는 A(암페어)." },
                { title: "전류계는 길 중간에", body: "전기가 지나가는 길 한가운데에 끼워야 흐르는 양을 잴 수 있어요." },
              ],
        tasks: [
          {
            text: `반짝이는 배터리를 누르고 ${to}V로 바꿔 보세요. 전류계 숫자를 잘 보세요!`,
            focus: "battery",
            praise: `${num(from / r)}A → ${num(to / r)}A! 미는 힘이 바뀌니 흐르는 양도 바뀌었어요.`,
            check: (d) => voltage(d) === to,
          },
          {
            text: "전선 하나를 눌러 고르고 Delete 키로 끊어 보세요.",
            praise: "전류가 0! 길이 끊기면 전기는 못 흘러요.",
            check: (d, res) => d.wires.length < 3 && Math.abs(reading(d, res, "ammeter")?.current ?? 1) < 1e-4,
          },
          {
            text: "깜빡이는 회색 선을 따라 다시 이어 보세요.",
            praise: "한 바퀴가 이어져서 다시 흘러요!",
            check: (d, res) => d.wires.length >= 3 && dev.on(d, res),
          },
        ],
        quiz: rng.chance(0.5)
          ? quiz("미는 힘(전압)을 두 배로 하면 흐르는 양(전류)은?", "두 배가 돼요", "정답! 세게 밀면 많이 흘러요.", [
              ["반으로 줄어요", "반대예요. 세게 밀면 더 많이 흘러요."],
              ["그대로예요", "미는 힘이 바뀌면 흐르는 양도 바뀌어요."],
            ])
          : quiz("전류계는 어디에 끼워야 할까요?", "전기 길 중간에", "맞아요! 전기가 꼭 지나가는 곳에 끼워요.", [
              ["배터리 옆에 따로", "길 위에 끼워야 흐르는 전기가 지나가요."],
              ["아무 데나 놓아도 돼요", "길 중간에 끼워야 잴 수 있어요."],
            ]),
      };
    },
  },
  {
    id: "ohm",
    track: "sprout",
    name: "저항",
    learnedBy: "microwave",
    summary: "🚧 저항(Ω) = 오르막길. 클수록 전류가 줄고, 저항은 전기를 열로 먹어요.",
    make(rng, kind) {
      const s = rng.pick([
        { title: "토스터 열선", emoji: "🍞" },
        { title: "전기장판", emoji: "🛏️" },
        { title: "헤어드라이어", emoji: "💨" },
        { title: "밝기 낮춤 등", emoji: "🔅" },
      ]);
      const up = rng.pick([20, 50]);
      const a = rng.pick([10, 20]);
      const b = rng.pick([50]);
      return {
        title: s.title,
        emoji: s.emoji,
        story: "오르막(저항)을 높였다 낮췄다 해 봐요!",
        quantity: "R",
        showShare: true,
        target: () =>
          doc(
            [battery(16, 18, 6), part("resistor", "R1", 27, 9, { resistance: 10, ratedW: 5 }), part("lamp", "L1", 39, 7)],
            wires("BT1:+ R1:1", "R1:2 L1:1", "L1:2 BT1:-"),
          ),
        concept:
          kind === "review"
            ? [{ title: "🔁 다시 보기: 저항", body: "전선은 평평한 길, 저항은 오르막길이에요. 오르막이 높을수록 덜 흘러요.", diagram: "resistance" as const }]
            : [
                { title: "🚧 저항은 오르막길", body: "전선은 평평해서 쌩쌩, 저항은 오르막이라 낑낑. 그래서 덜 흘러요.", diagram: "resistance" as const },
                { title: "열이 나요", body: `${s.title}처럼 저항은 전기를 먹고 따뜻해져요. 그래서 열을 내는 물건에 써요.` },
              ],
        tasks: [
          {
            text: `반짝이는 저항을 누르고, 오른쪽 아래 카드에서 ${up}Ω을 골라 오르막을 높여 보세요.`,
            focus: "resistor",
            praise: "꼬마전구가 어두워졌죠? 오르막이 높아져 덜 흘러요.",
            check: (d) => ohms(d) === up,
          },
          {
            text: "다시 저항을 10Ω으로 낮춰서 꼬마전구를 환하게!",
            focus: "resistor",
            praise: "오르막이 낮아지니 다시 환해요!",
            check: (d, r) => ohms(d) === 10 && (reading(d, r, "lamp")?.brightness ?? 0) > 0.5,
          },
        ],
        quiz: quiz(`${a}Ω과 ${b}Ω 중 전기가 더 잘 흐르는 길은?`, `${a}Ω`, "정답! 숫자가 작을수록 오르막이 낮아요.", [
          [`${b}Ω`, "숫자가 클수록 오르막이 높아서 덜 흘러요."],
          ["똑같아요", "숫자가 다르면 흐르는 양도 달라요."],
        ]),
      };
    },
  },
  {
    id: "switch",
    track: "sprout",
    name: "스위치",
    learnedBy: "fridge",
    summary: "🚪 스위치 = 전기 길의 문. ON은 닫힌 회로, OFF는 열린 회로.",
    make(rng, kind) {
      const dev = rng.pick([LAMP_DEV, MOTOR_DEV, BUZZER_DEV]);
      const s = rng.pick(STORIES[dev.type]);
      return {
        title: s.title,
        emoji: s.emoji,
        story: `스위치로 켜고 끄는 ${s.title}!`,
        target: () =>
          doc(
            [battery(16, 18, dev.volts), part("slideSwitch", "SW1", 27, 9), part(dev.type, dev.id, 39, 9)],
            wires("BT1:+ SW1:1", `SW1:2 ${pin(dev, 1)}`, `${pin(dev, 2)} BT1:-`),
          ),
        concept:
          kind === "review"
            ? recap("스위치", "ON이면 길이 이어져 흐르고, OFF면 길이 끊겨 멈춰요.")
            : [{ title: "🚪 스위치는 문", body: "ON이면 길이 이어져 전기가 흘러요. OFF면 길이 끊겨 전기가 멈춰요." }],
        tasks: [
          { text: "반짝이는 스위치를 눌러 OFF로 만들어 보세요.", focus: "slideSwitch", praise: "멈췄어요. 길이 끊겼거든요!", check: (d) => switchOn(d) === false },
          {
            text: "스위치를 다시 눌러 ON!",
            focus: "slideSwitch",
            praise: `길이 이어져서 ${dev.word}!`,
            check: (d, r) => switchOn(d) === true && dev.on(d, r),
          },
        ],
        quiz: rng.chance(0.5)
          ? quiz("스위치를 ON 하면 전기 길은?", "이어져요", "맞아요! ON = 닫힌 회로.", [
              ["끊겨요", "끊기는 건 OFF예요."],
              ["반대로 흘러요", "방향은 그대로예요. 길이 이어질 뿐이에요."],
            ])
          : quiz("우리 집에서 스위치를 쓰는 곳은?", "방 전등", "정답! 벽 스위치로 길을 열고 닫아요.", [
              ["건전지 속", "건전지는 전기를 주는 통이에요."],
              ["전선 속", "전선은 길이에요. 문(스위치)은 따로 달아요."],
            ]),
      };
    },
  },
  {
    id: "watt",
    track: "sprout",
    name: "전력",
    learnedBy: "aircon",
    summary: "💪 전력(W) = 1초에 먹는 전기 = 전압 × 전류.",
    make(rng, kind) {
      const dev = rng.pick([LAMP_DEV, MOTOR_DEV]);
      const s = rng.pick(STORIES[dev.type]);
      const low = dev.type === "lamp" ? 1.5 : 3;
      const r = dev.type === "lamp" ? 10 : 20;
      const v = rng.pick([1.5, 3, 6, 9, 12]);
      const i = rng.pick([0.1, 0.2, 0.5, 2]);
      return {
        title: s.title,
        emoji: s.emoji,
        story: "얼마나 먹는지(전력) 재 봐요!",
        quantity: "P",
        showShare: true,
        target: () => doc([battery(16, 18, dev.volts), part(dev.type, dev.id, 33, 10)], wires(`BT1:+ ${pin(dev, 1)}`, `${pin(dev, 2)} BT1:-`)),
        concept:
          kind === "review"
            ? recap("전력", "전력은 1초에 먹는 전기예요. 전압 × 전류로 구해요. 단위는 W(와트).")
            : [
                { title: "💪 전력은 먹는 양", body: "전압 × 전류 = 전력(W). 1초에 전기를 얼마나 먹는지예요." },
                { title: "아래 칸을 보세요", body: `지금 ${s.title}는 ${num((dev.volts * dev.volts) / r)}W를 먹어요. 진짜 전자레인지는 1,000W나 먹어요!` },
              ],
        tasks: [
          {
            text: `반짝이는 배터리를 누르고 ${low}V로 낮춰 보세요. 먹는 양(W)을 보세요!`,
            focus: "battery",
            praise: `${num((low * low) / r)}W! 미는 힘이 반이면 먹는 양은 4분의 1이에요.`,
            check: (d) => voltage(d) === low,
          },
          {
            text: `다시 ${dev.volts}V로 올려요.`,
            focus: "battery",
            praise: "많이 먹으니 힘차게 일해요!",
            check: (d, res) => voltage(d) === dev.volts && dev.on(d, res),
          },
        ],
        quiz: quiz(`${v}V로 ${i}A가 흐르면 전력은 몇 W일까요?`, `${num(v * i)}W`, `정답! ${v} × ${i} = ${num(v * i)}W.`, [
          [`${num(v + i)}W`, "더하는 게 아니라 곱해요 (전압 × 전류)."],
          [`${num(v / i)}W`, "나누는 게 아니라 곱해요."],
          [`${num(v * i * 10)}W`, "곱셈을 다시 해 볼까요?"],
        ]),
      };
    },
  },
];

const CHANGE: Record<Device["type"], string> = { lamp: "밝기가 바뀌어요!", dcMotor: "도는 빠르기가 바뀌어요!", buzzer: "소리가 바뀌어요!" };

// ── 꼬마 발명가 주제 ──

const tpl = (id: string) => TEMPLATES.find((t) => t.id === id)!.build;

function seriesLamps(n: number) {
  const parts = [battery(10, 18, n === 2 ? 6 : 9)];
  const names = Array.from({ length: n }, (_, k) => `L${k + 1}`);
  names.forEach((id, k) => parts.push(part("lamp", id, 20 + k * 11, 6)));
  const w = [`BT1:+ L1:1`, ...names.slice(1).map((id, k) => `${names[k]}:2 ${id}:1`), `${names[n - 1]}:2 BT1:-`];
  return doc(parts, wires(...w));
}

function parallelLamps(n: number) {
  const parts = [battery(10, 18, 3)];
  const names = Array.from({ length: n }, (_, k) => `L${k + 1}`);
  names.forEach((id, k) => parts.push(part("lamp", id, 24, (n === 2 ? 4 : 2) + k * 8)));
  return doc(parts, wires(...names.flatMap((id) => [`BT1:+ ${id}:1`, `${id}:2 BT1:-`])));
}

const KID: Topic[] = [
  {
    id: "led",
    track: "kid",
    name: "LED와 저항",
    learnedBy: "kid-resistor",
    summary: "🚧 LED는 저항과 함께. 저항에 걸리는 전압 = 전원 − LED 전압.",
    make(rng, kind) {
      const color = rng.pick(["red", "yellow", "green"] as const);
      const base = rng.pick([470, 680]);
      const up = rng.pick([1000, 2200]);
      const v = rng.pick([5, 6, 9, 12]);
      const s = rng.pick([
        { title: "충전 표시등", emoji: "🔋" },
        { title: "공유기 불빛", emoji: "📶" },
        { title: "TV 대기 불빛", emoji: "📺" },
        { title: "비상구 표시", emoji: "🚪" },
      ]);
      return {
        title: s.title,
        emoji: s.emoji,
        story: "저항으로 LED를 지키며 밝기를 맞춰요!",
        quantity: "R",
        target: () =>
          doc(
            [battery(12, 18, 9), part("resistor", "R1", 23, 10, { resistance: base }), part("led", "LED1", 35, 10, { color })],
            wires("BT1:+ R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
          ),
        concept:
          kind === "review"
            ? recap("LED와 저항", "LED는 전기를 조금만 먹어야 해요. 저항이 남는 전압을 맡아서 LED를 지켜요.")
            : [{ title: "💡 LED 지킴이", body: "9V에서 LED는 약 2V만 쓰고, 남는 7V는 저항이 맡아요. 저항이 크면 전류가 줄어 어두워져요." }],
        tasks: [
          {
            text: `반짝이는 저항을 누르고 ${up >= 2000 ? "2.2kΩ" : "1kΩ"} 이상으로 올려 보세요.`,
            focus: "resistor",
            praise: "LED가 어두워졌어요. 전류가 줄었거든요.",
            check: (d) => (ohms(d) ?? 0) >= up,
          },
          {
            text: `저항을 다시 ${base}Ω으로 맞춰 보세요.`,
            focus: "resistor",
            praise: "알맞은 밝기로 돌아왔어요!",
            check: (d) => ohms(d) === base,
          },
        ],
        quiz: quiz(`${v}V 전원으로 빨간 LED(약 2V)를 켜면 저항에 걸리는 전압은?`, `${v - 2}V`, `정답! ${v} − 2 = ${v - 2}V를 저항이 맡아요.`, [
          [`${v}V`, "LED가 2V를 쓰고 남은 만큼만 저항에 걸려요."],
          [`${v + 2}V`, "전원보다 클 수는 없어요. 빼야 해요."],
          ["2V", "2V는 LED 몫이에요."],
        ]),
      };
    },
  },
  {
    id: "series",
    track: "kid",
    name: "직렬",
    learnedBy: "kid-series",
    summary: "🔗 직렬 = 한 줄로 잇기. 전압을 나눠 갖고, 하나가 끊기면 모두 꺼져요.",
    make(rng, kind) {
      const n = rng.pick([2, 3]);
      const v = n === 2 ? 6 : 9;
      return {
        title: `직렬 전구 ${n}개`,
        emoji: "🔗",
        story: `꼬마전구 ${n}개를 한 줄로 이어 봐요!`,
        target: () => seriesLamps(n),
        concept:
          kind === "review"
            ? recap("직렬", "길이 하나뿐이라 전압을 나눠 갖고, 하나가 빠지면 모두 꺼져요.")
            : [{ title: "🔗 한 줄 = 직렬", body: `${v}V를 꼬마전구 ${n}개가 ${v / n}V씩 나눠 가져요.` }],
        tasks: [
          {
            text: "반짝이는 꼬마전구 하나를 눌러 고르고 Delete 키로 빼 보세요.",
            focus: "lamp",
            praise: "나머지도 모두 꺼졌죠? 길이 하나라서 그래요.",
            check: (d, r) => lamps(d).length === n - 1 && lamps(d).every((c) => (r.components[c.id]?.brightness ?? 0) < 0.05),
          },
          {
            text: "꼬마전구를 다시 놓고 회색 선을 따라 이어 보세요.",
            praise: "다시 한 줄로 이어져서 모두 켜졌어요!",
            check: (d, r) => lamps(d).length === n && lamps(d).every((c) => (r.components[c.id]?.brightness ?? 0) > 0.5),
          },
        ],
        quiz: quiz(`${v}V 전원에 같은 꼬마전구 ${n}개를 직렬로 이으면 하나는 몇 V?`, `${v / n}V`, `정답! ${v} ÷ ${n} = ${v / n}V.`, [
          [`${v}V`, "직렬은 나눠 가져요. 병렬이면 각자 전체 전압을 받아요."],
          [`${v * n}V`, "전원보다 많이 받을 수는 없어요."],
        ]),
      };
    },
  },
  {
    id: "parallel",
    track: "kid",
    name: "병렬",
    learnedBy: "kid-parallel",
    summary: "🔀 병렬 = 나란히 잇기. 각자 전원 전압을 그대로 받고, 전류는 더해져요.",
    make(rng, kind) {
      const n = rng.pick([2, 3]);
      return {
        title: `병렬 전구 ${n}개`,
        emoji: "🔀",
        story: `꼬마전구 ${n}개를 나란히 이어 봐요!`,
        target: () => parallelLamps(n),
        concept:
          kind === "review"
            ? recap("병렬", "길이 여러 갈래라 각자 전원 전압을 받고, 하나가 빠져도 나머지는 켜져요.")
            : [{ title: "🔀 나란히 = 병렬", body: `꼬마전구 ${n}개가 모두 3V를 받아요. 배터리는 0.3A × ${n} = ${num(0.3 * n)}A를 내보내요.` }],
        tasks: [
          {
            text: "반짝이는 꼬마전구 하나를 눌러 고르고 Delete 키로 빼 보세요.",
            focus: "lamp",
            praise: "나머지는 그대로 켜져 있어요! 길이 따로따로예요.",
            check: (d, r) => lamps(d).length === n - 1 && lamps(d).every((c) => (r.components[c.id]?.brightness ?? 0) > 0.5),
          },
          {
            text: "꼬마전구를 다시 놓고 회색 선을 따라 이어 보세요.",
            praise: "모두 환해요!",
            check: (d, r) => lamps(d).filter((c) => (r.components[c.id]?.brightness ?? 0) > 0.5).length === n,
          },
        ],
        quiz: quiz(`0.3A짜리 꼬마전구 ${n}개를 병렬로 이으면 배터리 전류는?`, `${num(0.3 * n)}A`, "정답! 갈래마다 흐르는 전류가 더해져요.", [
          ["0.3A", "갈래가 늘면 배터리가 더 많이 내보내요."],
          [`${num(0.3 / n)}A`, "나누는 건 직렬의 전압이에요. 병렬 전류는 더해져요."],
        ]),
      };
    },
  },
  {
    id: "motor",
    track: "kid",
    name: "모터 속도",
    learnedBy: "kid-fan",
    summary: "🌀 DC 모터는 3~6V. 전압이 높을수록 빨리 돌아요.",
    make(rng, kind) {
      const s = rng.pick(STORIES.dcMotor);
      const s2 = rng.pick(["약풍", "산들바람"]);
      return {
        title: s.title,
        emoji: s.emoji,
        story: "전압으로 모터 빠르기를 바꿔요!",
        target: tpl("fan"),
        concept: kind === "review" ? recap("모터", "DC 모터는 3~6V. 전압이 높을수록 빨리 돌아요.") : [{ title: "🌀 모터 빠르기", body: "전압을 올리면 빨리, 내리면 천천히 돌아요. 9V는 너무 세요!" }],
        tasks: [
          {
            text: "반짝이는 배터리를 3V로 낮춰 보세요.",
            focus: "battery",
            praise: `천천히 돌아요. ${s2}!`,
            check: (d, r) => voltage(d) === 3 && (reading(d, r, "dcMotor")?.speed ?? 0) > 0.2,
          },
          {
            text: "다시 6V로 올려 강풍으로!",
            focus: "battery",
            praise: "힘차게 돌아요. 강풍!",
            check: (d, r) => voltage(d) === 6 && (reading(d, r, "dcMotor")?.speed ?? 0) > 0.8,
          },
          { text: "스위치를 눌러 꺼 보세요.", focus: "slideSwitch", praise: "멈췄어요!", check: (d) => switchOn(d) === false },
        ],
        quiz: quiz("DC 모터를 더 빨리 돌리려면?", "전압을 알맞게 올려요 (6V까지)", "정답! 정격 안에서 전압을 올려요.", [
          ["전선을 길게 해요", "길이는 빠르기와 거의 상관없어요."],
          ["스위치를 두 번 눌러요", "스위치는 켜고 끄기만 해요."],
        ]),
      };
    },
  },
  {
    id: "pot",
    track: "kid",
    name: "가변저항",
    learnedBy: "kid-moodlight",
    summary: "🌙 가변저항 노브로 저항값을 바꿔 밝기를 조절해요.",
    make(rng, kind) {
      const s = rng.pick([{ title: "수면등", emoji: "🌙" }, { title: "독서등", emoji: "📖" }, { title: "캠핑 무드등", emoji: "🔥" }]);
      const low = rng.chance(0.5);
      return {
        title: s.title,
        emoji: s.emoji,
        story: "노브를 돌려 밝기를 바꿔요!",
        target: tpl("moodlight"),
        concept: kind === "review" ? recap("가변저항", "노브를 돌리면 저항이 바뀌어요. 저항이 작을수록 밝아요.") : [{ title: "🎛 노브 = 저항 바꾸기", body: "노브를 돌리면 저항값이 바뀌어 LED 밝기가 달라져요." }],
        tasks: [
          {
            text: `반짝이는 가변저항을 누르고 노브를 ${low ? "왼쪽 끝(0%) 쪽" : "오른쪽 끝(100%) 쪽"}으로 돌려 보세요.`,
            focus: "potentiometer",
            praise: "밝기가 바뀌었죠?",
            check: (d) => {
              const w = props<{ wiper: number }>(d, "potentiometer")?.wiper ?? 0.5;
              return low ? w <= 0.1 : w >= 0.9;
            },
          },
        ],
        quiz: quiz("가변저항을 돌려 저항을 크게 하면 LED는?", "어두워져요", "정답! 저항이 크면 전류가 줄어요.", [
          ["밝아져요", "반대예요. 저항이 작을 때 밝아요."],
          ["색이 바뀌어요", "색은 LED마다 정해져 있어요."],
        ]),
      };
    },
  },
  {
    id: "cds",
    track: "kid",
    name: "빛 센서",
    learnedBy: "kid-sunlight",
    summary: "☀️ CDS는 밝을수록 저항이 작아져요.",
    make(rng, kind) {
      const dark = rng.pick([10, 20, 30]);
      return {
        title: rng.pick(["햇빛 따라 등", "밝기 감지등", "해바라기 등"]),
        emoji: "☀️",
        story: "주변 밝기에 따라 바뀌는 등을 만들어요!",
        target: () =>
          doc(
            [battery(12, 18, 9), part("cds", "LDR1", 23, 10, { light: 100 }), part("led", "LED1", 35, 10, { color: "yellow" })],
            wires("BT1:+ LDR1:1", "LDR1:2 LED1:A", "LED1:K BT1:-"),
          ),
        concept: kind === "review" ? recap("CDS", "밝을수록 저항이 작아져 전기가 잘 흘러요.") : [{ title: "☀️ 빛 센서", body: "CDS는 밝으면 길이 넓어지고, 어두우면 좁아져요." }],
        tasks: [
          {
            text: `반짝이는 CDS 광센서를 누르고 주변 밝기를 ${dark}% 이하로 내려 보세요.`,
            focus: "cds",
            praise: "어두워지니 LED도 약해졌어요!",
            check: (d) => (props<{ light: number }>(d, "cds")?.light ?? 100) <= dark,
          },
        ],
        quiz: quiz("CDS 광센서는 어두워지면 저항이?", "커져요", "정답! 어두우면 길이 좁아져요.", [
          ["작아져요", "작아지는 건 밝을 때예요."],
          ["그대로예요", "빛에 따라 바뀌는 게 CDS의 특징이에요."],
        ]),
      };
    },
  },
  {
    id: "bell",
    track: "kid",
    name: "초인종",
    learnedBy: "kid-doorbell",
    summary: "🔔 푸시 버튼은 누르는 동안만 이어져요.",
    make(rng, kind) {
      const s = rng.pick(STORIES.buzzer);
      return {
        title: s.title,
        emoji: s.emoji,
        story: "버튼을 누르는 동안 울려요!",
        target: tpl("doorbell"),
        concept: kind === "review" ? recap("푸시 버튼", "누르는 동안만 이어져요.") : [{ title: "🔘 푸시 버튼", body: "누르는 동안만 길이 이어지고, 손을 떼면 끊겨요." }],
        tasks: [
          { text: "반짝이는 버튼의 빨간 부분을 꾹 누르고 있어 보세요.", focus: "pushButton", praise: "삐—!", check: (d, r) => !!reading(d, r, "buzzer")?.sounding },
          {
            text: "배터리를 1.5V로 낮추고 다시 눌러 보세요. 울릴까요?",
            focus: "battery",
            praise: "조용하죠? 부저는 2.5V는 넘어야 울려요.",
            check: (d) => voltage(d) === 1.5,
          },
        ],
        quiz: quiz("부저는 + 와 − 방향이 있을까요?", "있어요", "정답! + 를 전원 + 쪽에 이어야 울려요.", [
          ["없어요", "부저는 방향이 있어서 거꾸로 이으면 안 울려요."],
          ["색에 따라 달라요", "색이 아니라 + − 표시를 보면 돼요."],
        ]),
      };
    },
  },
];

const TOPICS: Topic[] = [...SPROUT, ...KID];
const topicsOf = (track: Track) => TOPICS.filter((t) => t.track === track);

// ── 다음 수업 고르기 ──

const PREFIX = "gen-";
const key = (track: Track, id: string) => `${track}:${id}`;

/** `gen-주제-번호` → 수업 */
export function endlessLesson(id: string): Lesson | undefined {
  const m = /^gen-([a-z0-9-]+)-(\d+)(r?)$/.exec(id);
  if (!m) return undefined;
  const topic = TOPICS.find((t) => t.id === m[1]);
  if (!topic) return undefined;
  const seq = Number(m[2]);
  const kind: Kind = m[3] ? "review" : "new";
  const body = topic.make(rngOf(hash(topic.id) + seq * 7919), kind);
  return { ...body, id, track: topic.track, summary: topic.summary, endless: { kind, seq, topic: topic.name } };
}

/** 주제마다: 몇 번 배웠는지, 마지막으로 언제 배웠는지 (정해진 수업도 한 번으로 친다) */
function history(track: Track, cleared: Record<string, string>) {
  return topicsOf(track).map((t) => {
    const times = Object.entries(cleared)
      .filter(([k]) => k.startsWith(key(track, `${PREFIX}${t.id}-`)) || (t.learnedBy && k === key(track, t.learnedBy)))
      .map(([, at]) => at);
    return { t, count: times.length, last: times.sort().at(-1) ?? "" };
  });
}

/**
 * 새 묶음: 덜 배운 주제부터 size개 (방금 묶음의 주제는 뒤로). 번호는 묶음마다 겹치지 않게 round×10부터.
 * 이미 배운 주제는 "r"(다시 연습) 수업으로 만든다.
 */
export function endlessBatch(track: Track, cleared: Record<string, string>, round: number, size: number, previous: string[] = []): string[] {
  // 방금 묶음에 나온 주제는 뒤로 (안 풀고 넘겨도 다른 주제가 나오게)
  const shown = (id: string) => previous.some((p) => p.startsWith(`${PREFIX}${id}-`));
  const order = history(track, cleared).sort(
    (a, b) => Number(shown(a.t.id)) - Number(shown(b.t.id)) || a.count - b.count || a.last.localeCompare(b.last),
  );
  return Array.from({ length: size }, (_, i) => {
    const x = order[i % order.length];
    return `${PREFIX}${x.t.id}-${round * 10 + i + 1}${x.count > 0 ? "r" : ""}`;
  });
}

/** 정해진 수업에 없던 주제 중 배운 것의 한 줄 정리 */
export function endlessLearned(track: Track, cleared: Record<string, string>): string[] {
  return history(track, cleared)
    .filter((x) => !x.t.learnedBy && x.count > 0)
    .map((x) => x.t.summary);
}

/** 시험용: 모든 주제의 수업을 여러 숫자로 만들어 본다 */
export function sampleEndless(perTopic: number): Lesson[] {
  return TOPICS.flatMap((t) =>
    Array.from({ length: perTopic }, (_, i) => endlessLesson(`${PREFIX}${t.id}-${i + 1}${i % 3 === 2 ? "r" : ""}`)!),
  );
}


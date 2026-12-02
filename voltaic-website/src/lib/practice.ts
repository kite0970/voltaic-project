import type { SimulationResult } from "./circuit/simulate";
import type { AnyComponent, BatteryVoltage, CircuitDoc, ComponentType } from "./circuit/types";
import { simulateWith, withSwitches } from "./missions";
import { doc, part, wires } from "./templates";

/**
 * 직접 만들기 연습 (새싹·꼬마). 수업에서 배운 회로와 원리는 같지만 모양이 다르다.
 * 배터리가 오른쪽·위쪽에 있거나, 물건이 바뀌거나, 부품 순서가 다르다.
 * 정답 모양을 맞히는 게 아니라 "원리대로 동작하는지"로 판정한다.
 */

export type BuildLevel = "sprout" | "kid";

export interface BuildPractice {
  id: string;
  title: string;
  emoji: string;
  /** 같은 원리를 배운 수업 */
  principle: string;
  goal: string;
  /** 수업 회로와 무엇이 다른지 */
  twist: string;
  solution(): CircuitDoc;
  check(doc: CircuitDoc, result: SimulationResult): boolean;
}

interface Topic {
  id: string;
  level: BuildLevel;
  make(pick: <T>(items: readonly T[]) => T): Omit<BuildPractice, "id">;
}

// ── 판정 도구 ──

const ofType = (d: CircuitDoc, type: ComponentType) => d.components.filter((c) => c.type === type);
const battery = (d: CircuitDoc) => ofType(d, "battery")[0]?.properties as { voltage: number } | undefined;
const quiet = (r: SimulationResult) => !r.diagnostics.some((x) => x.level !== "info");

type Dev = "lamp" | "dcMotor" | "buzzer";
const DEV: Record<Dev, { label: string; volts: BatteryVoltage; word: string; on(r: SimulationResult, c: AnyComponent): boolean }> = {
  lamp: { label: "꼬마전구", volts: 3, word: "불을 켜", on: (r, c) => (r.components[c.id]?.brightness ?? 0) > 0.3 },
  dcMotor: { label: "모터", volts: 6, word: "돌려", on: (r, c) => (r.components[c.id]?.speed ?? 0) > 0.3 },
  buzzer: { label: "부저", volts: 6, word: "울려", on: (r, c) => !!r.components[c.id]?.sounding },
};
/** 회로 안의 그 물건이 하나라도 켜졌나 */
const devOn = (d: CircuitDoc, r: SimulationResult, dev: Dev) => ofType(d, dev).some((c) => DEV[dev].on(r, c));

// ── 모양: 수업과 다른 자리 배치 (배터리가 첫 번째) ──

const PINS: Partial<Record<ComponentType, [string, string]>> = {
  battery: ["+", "-"],
  dcMotor: ["+", "-"],
  buzzer: ["+", "-"],
  ammeter: ["+", "-"],
  led: ["A", "K"],
  potentiometer: ["1", "W"],
};
const pinsOf = (type: ComponentType) => PINS[type] ?? ["1", "2"];

const SHAPES: Record<number, [number, number][][]> = {
  2: [
    [[34, 18], [16, 7]],
    [[16, 6], [32, 16]],
    [[24, 21], [24, 7]],
  ],
  3: [
    [[38, 18], [28, 8], [16, 8]],
    [[16, 6], [30, 6], [30, 17]],
    [[24, 21], [14, 10], [34, 10]],
  ],
  4: [
    [[40, 20], [34, 8], [24, 8], [14, 14]],
    [[14, 6], [26, 6], [38, 10], [26, 18]],
  ],
};

type Spec = [ComponentType, string, Record<string, unknown>?];

/** 배터리 → 부품들 → 배터리로 한 바퀴 (직렬) */
function loop(specs: Spec[], shape: number): CircuitDoc {
  const spots = SHAPES[specs.length][shape % SHAPES[specs.length].length];
  const comps = specs.map(([type, id, props], i) => part(type, id, spots[i][0], spots[i][1], props as never));
  const chain = specs.map(([type, id]) => pinsOf(type).map((p) => `${id}:${p}`));
  const pairs: string[] = [];
  for (let i = 0; i < chain.length; i++) {
    const from = chain[i][i === 0 ? 0 : 1];
    const to = i + 1 < chain.length ? chain[i + 1][0] : chain[0][1];
    pairs.push(`${from} ${to}`);
  }
  return doc(comps, wires(...pairs));
}

// ── 주제 ──

const TOPICS: Topic[] = [
  {
    id: "volt",
    level: "sprout",
    make(pick) {
      const dev = pick(["lamp", "dcMotor"] as const);
      const shape = pick([0, 1, 2]);
      const v = DEV[dev].volts;
      return {
        title: dev === "lamp" ? "배터리가 오른쪽에!" : "모터 돌리기",
        emoji: dev === "lamp" ? "💡" : "🌀",
        principle: "깜빡깜빡 전구 (전압)",
        goal: `배터리와 ${DEV[dev].label}를 이어 ${DEV[dev].word} 보세요. 배터리는 ${v}V로 맞춰요.`,
        twist: "수업 때와 자리가 달라요. 그래도 + 에서 나와 − 로 돌아오면 돼요.",
        solution: () => loop([["battery", "BT1", { voltage: v }], [dev, dev === "lamp" ? "L1" : "M1"]], shape),
        check: (d, r) => battery(d)?.voltage === v && devOn(d, r, dev) && quiet(r),
      };
    },
  },
  {
    id: "amp",
    level: "sprout",
    make(pick) {
      const dev = pick(["lamp", "dcMotor"] as const);
      return {
        title: "흐르는 양 재기",
        emoji: "📏",
        principle: "미니 선풍기 (전류)",
        goal: `${DEV[dev].label}를 ${DEV[dev].word}고, 전류계를 길 중간에 끼워 흐르는 양을 재 보세요.`,
        twist: "전류계가 배터리 바로 옆이 아니라 다른 자리에 있어도 돼요. 길 중간이기만 하면 OK!",
        solution: () =>
          loop([["battery", "BT1", { voltage: DEV[dev].volts }], [dev, dev === "lamp" ? "L1" : "M1"], ["ammeter", "AM1"]], pick([0, 1, 2])),
        check: (d, r) => devOn(d, r, dev) && ofType(d, "ammeter").some((c) => Math.abs(r.components[c.id]?.current ?? 0) > 0.05),
      };
    },
  },
  {
    id: "ohm",
    level: "sprout",
    make(pick) {
      return {
        title: "6V로 꼬마전구 지키기",
        emoji: "🚧",
        principle: "전자레인지 속 불빛 (저항)",
        goal: "6V 배터리에 꼬마전구를 바로 이으면 너무 세요. 저항을 함께 이어 꼬마전구가 망가지지 않게 켜 보세요.",
        twist: "저항이 꼬마전구 뒤쪽에 있어도 똑같이 지켜 줘요. 한 줄이면 순서는 상관없어요.",
        solution: () => loop([["battery", "BT1", { voltage: 6 }], ["lamp", "L1"], ["resistor", "R1", { resistance: 10, ratedW: 5 }]], pick([0, 1, 2])),
        check: (d, r) =>
          battery(d)?.voltage === 6 &&
          devOn(d, r, "lamp") &&
          ofType(d, "resistor").some((c) => Math.abs(r.components[c.id]?.current ?? 0) > 0.05) &&
          quiet(r),
      };
    },
  },
  {
    id: "switch",
    level: "sprout",
    make(pick) {
      const dev = pick(["lamp", "dcMotor", "buzzer"] as const);
      return {
        title: `스위치로 ${DEV[dev].label} 켜고 끄기`,
        emoji: "🚪",
        principle: "냉장고 문 불빛 (스위치)",
        goal: `스위치를 ON 하면 ${DEV[dev].label}가 켜지고, OFF 하면 꺼지게 만들어 보세요.`,
        twist: "스위치가 물건 뒤쪽(− 쪽)에 있어도 길을 끊을 수 있어요.",
        solution: () =>
          loop([["battery", "BT1", { voltage: DEV[dev].volts }], [dev, { lamp: "L1", dcMotor: "M1", buzzer: "BZ1" }[dev]], ["slideSwitch", "SW1"]], pick([0, 1, 2])),
        check: (d) => ofType(d, "slideSwitch").length > 0 && devOn(d, withSwitches(d, true), dev) && !devOn(d, withSwitches(d, false), dev),
      };
    },
  },
  {
    id: "watt",
    level: "sprout",
    make(pick) {
      const dev = pick(["lamp", "dcMotor"] as const);
      const w = dev === "lamp" ? 0.9 : 1.8;
      return {
        title: `${w}W 먹게 하기`,
        emoji: "💪",
        principle: "에어컨 바람 (전력)",
        goal: `${DEV[dev].label}가 딱 ${w}W를 먹게 만들어 보세요. 배터리 전압을 골라 봐요.`,
        twist: "숫자 맞히기 문제예요. 아래 ‘소비전력(P)’ 칸을 보면서 맞춰요.",
        solution: () => loop([["battery", "BT1", { voltage: DEV[dev].volts }], [dev, dev === "lamp" ? "L1" : "M1"]], pick([0, 1, 2])),
        check: (d, r) => devOn(d, r, dev) && Math.abs(r.summary.power - w) < 0.05,
      };
    },
  },
  {
    id: "button",
    level: "sprout",
    make(pick) {
      const dev = pick(["lamp", "buzzer"] as const);
      return {
        title: dev === "lamp" ? "누르면 켜지는 불" : "누르면 울리는 벨",
        emoji: "🔘",
        principle: "누름 버튼",
        goal: `누름 버튼을 누르는 동안만 ${DEV[dev].label}가 ${dev === "lamp" ? "켜지게" : "울리게"} 만들어 보세요.`,
        twist: "버튼 자리는 어디든 괜찮아요. 길 위에만 있으면 돼요.",
        solution: () => loop([["battery", "BT1", { voltage: DEV[dev].volts }], ["pushButton", "SW1"], [dev, dev === "lamp" ? "L1" : "BZ1"]], pick([0, 1, 2])),
        check: (d) => ofType(d, "pushButton").length > 0 && devOn(d, withSwitches(d, true), dev) && !devOn(d, withSwitches(d, false), dev),
      };
    },
  },
  {
    id: "two-lamps",
    level: "sprout",
    make(pick) {
      return {
        title: "꼬마전구 두 개 한 줄로",
        emoji: "🔗",
        principle: "꼬마전구 두 개",
        goal: "6V 배터리에 꼬마전구 두 개를 한 줄로 이어 둘 다 알맞게 켜 보세요.",
        twist: "꼬마전구가 위아래로 놓여 있어도 한 줄이면 반씩 나눠 가져요.",
        solution: () => loop([["battery", "BT1", { voltage: 6 }], ["lamp", "L1"], ["lamp", "L2"]], pick([0, 1, 2])),
        check: (d, r) => {
          const ls = ofType(d, "lamp");
          return ls.length >= 2 && ls.every((c) => DEV.lamp.on(r, c)) && quiet(r);
        },
      };
    },
  },
  // ── 꼬마 발명가 ──
  {
    id: "led",
    level: "kid",
    make(pick) {
      const color = pick(["red", "green", "yellow", "blue"] as const);
      return {
        title: "LED 지킴이",
        emoji: "🚧",
        principle: "LED 지킴이, 저항 부품",
        goal: "9V 배터리로 LED를 켜 보세요. LED가 망가지지 않게 저항도 꼭 함께!",
        twist: "저항을 LED 뒤(K 쪽)에 달아도 똑같이 LED를 지켜요.",
        solution: () => loop([["battery", "BT1", { voltage: 9 }], ["led", "LED1", { color }], ["resistor", "R1", { resistance: 470 }]], pick([0, 1, 2])),
        check: (d, r) => battery(d)?.voltage === 9 && ofType(d, "led").some((c) => (r.components[c.id]?.brightness ?? 0) > 0.2) && quiet(r),
      };
    },
  },
  {
    id: "series",
    level: "kid",
    make(pick) {
      const n = pick([2, 3]);
      const v = n === 2 ? 6 : 9;
      return {
        title: `직렬 전구 ${n}개`,
        emoji: "🔗",
        principle: "직렬 전구 두 개",
        goal: `${v}V 배터리에 꼬마전구 ${n}개를 한 줄(직렬)로 이어 모두 알맞게 켜 보세요.`,
        twist: "꼬마전구가 꺾인 줄 모양으로 놓여 있어도 길이 하나면 직렬이에요.",
        solution: () =>
          loop([["battery", "BT1", { voltage: v }], ...Array.from({ length: n }, (_, k) => ["lamp", `L${k + 1}`] as Spec)], pick([0, 1])),
        check: (d, r) => {
          const ls = ofType(d, "lamp");
          const cur = ls.map((c) => Math.abs(r.components[c.id]?.current ?? 0));
          return ls.length >= n && ls.every((c) => DEV.lamp.on(r, c)) && Math.max(...cur) - Math.min(...cur) < 1e-3 && quiet(r);
        },
      };
    },
  },
  {
    id: "parallel",
    level: "kid",
    make() {
      return {
        title: "나란히 전구 두 개",
        emoji: "🔀",
        principle: "병렬 전구 두 개",
        goal: "3V 배터리에 꼬마전구 두 개를 나란히(병렬) 이어 둘 다 환하게 켜 보세요.",
        twist: "수업 때는 위아래로 놓았지만, 이번엔 옆으로 나란히! 모양이 달라도 갈래가 둘이면 병렬이에요.",
        solution: () =>
          doc(
            [part("battery", "BT1", 14, 18, { voltage: 3 }), part("lamp", "L1", 26, 8), part("lamp", "L2", 36, 8)],
            wires("BT1:+ L1:1", "L1:2 BT1:-", "BT1:+ L2:1", "L2:2 BT1:-"),
          ),
        check: (d, r) => {
          const ls = ofType(d, "lamp");
          return ls.length >= 2 && ls.every((c) => (r.components[c.id]?.brightness ?? 0) > 0.8) && quiet(r);
        },
      };
    },
  },
  {
    id: "fan",
    level: "kid",
    make(pick) {
      return {
        title: "스위치 달린 선풍기",
        emoji: "🌀",
        principle: "미니 선풍기",
        goal: "6V 배터리로 모터를 돌리고, 스위치로 켜고 끌 수 있게 만들어 보세요.",
        twist: "스위치가 모터 뒤쪽에 있어도 길을 끊을 수 있어요.",
        solution: () => loop([["battery", "BT1", { voltage: 6 }], ["dcMotor", "M1"], ["slideSwitch", "SW1"]], pick([0, 1, 2])),
        check: (d) => ofType(d, "slideSwitch").length > 0 && devOn(d, withSwitches(d, true), "dcMotor") && !devOn(d, withSwitches(d, false), "dcMotor"),
      };
    },
  },
  {
    id: "bell",
    level: "kid",
    make(pick) {
      return {
        title: "현관 벨",
        emoji: "🔔",
        principle: "초인종",
        goal: "푸시 버튼을 누르는 동안만 부저가 울리게 만들어 보세요. 부저는 + 방향을 맞춰요.",
        twist: "버튼이 부저 뒤에 있어도 똑같이 동작해요.",
        solution: () => loop([["battery", "BT1", { voltage: 6 }], ["buzzer", "BZ1"], ["pushButton", "SW1"]], pick([0, 1, 2])),
        check: (d) => devOn(d, withSwitches(d, true), "buzzer") && !devOn(d, withSwitches(d, false), "buzzer"),
      };
    },
  },
  {
    id: "pot",
    level: "kid",
    make(pick) {
      return {
        title: "노브로 밝기 조절",
        emoji: "🎛",
        principle: "밝기 조절 무드등",
        goal: "가변저항 노브를 돌리면 LED 밝기가 바뀌게 만들어 보세요. (보호 저항도 함께!)",
        twist: "가변저항을 LED 뒤에 달아도 밝기가 바뀌어요.",
        solution: () =>
          loop(
            [["battery", "BT1", { voltage: 9 }], ["resistor", "R1", { resistance: 390 }], ["led", "LED1", { color: "yellow" }], ["potentiometer", "RV1", { total: 1000, wiper: 0.5 }]],
            pick([0, 1]),
          ),
        check: (d, r) => {
          if (!ofType(d, "potentiometer").length || !quiet(r)) return false;
          const led = (x: SimulationResult) => Math.max(0, ...ofType(d, "led").map((c) => x.components[c.id]?.brightness ?? 0));
          return led(r) > 0.05 && Math.abs(led(simulateWith(d, "potentiometer", { wiper: 0.05 })) - led(simulateWith(d, "potentiometer", { wiper: 0.95 }))) > 0.1;
        },
      };
    },
  },
  {
    id: "cds",
    level: "kid",
    make(pick) {
      return {
        title: "어두우면 약해지는 등",
        emoji: "☀️",
        principle: "햇빛 감지등",
        goal: "CDS 광센서와 LED를 이어, 밝을 때 LED가 켜지고 어두우면 약해지게 만들어 보세요.",
        twist: "CDS가 LED 뒤에 있어도 똑같이 빛을 느껴요.",
        solution: () => loop([["battery", "BT1", { voltage: 9 }], ["led", "LED1", { color: "yellow" }], ["cds", "LDR1", { light: 100 }]], pick([0, 1, 2])),
        check: (d, r) => {
          if (!ofType(d, "cds").length || !quiet(r)) return false;
          const led = (x: SimulationResult) => Math.max(0, ...ofType(d, "led").map((c) => x.components[c.id]?.brightness ?? 0));
          return led(simulateWith(d, "cds", { light: 100 })) > led(simulateWith(d, "cds", { light: 0 })) + 0.1;
        },
      };
    },
  },
];

const topicsOf = (level: BuildLevel) => TOPICS.filter((t) => t.level === level);

/** `b-주제-번호` → 연습 문제 */
export function buildById(id: string): BuildPractice | undefined {
  const m = /^b-([a-z0-9-]+)-(\d+)$/.exec(id);
  const topic = m && TOPICS.find((t) => t.id === m[1]);
  if (!topic) return undefined;
  let s = (Number(m[2]) * 2654435761) >>> 0 || 1;
  const pick = <T>(items: readonly T[]): T => {
    s = (s * 1103515245 + 12345) >>> 0;
    return items[(s >>> 8) % items.length];
  };
  return { ...topic.make(pick), id };
}

export const buildKey = (level: BuildLevel, id: string) => `${level}:build:${id}`;

/** 새 묶음: 덜 푼 주제부터 size개 (방금 묶음의 주제는 뒤로) */
export function buildBatch(level: BuildLevel, solved: Record<string, unknown>, round: number, size: number, previous: string[] = []): string[] {
  const shown = (t: Topic) => previous.some((p) => p.startsWith(`b-${t.id}-`));
  const count = (t: Topic) => Object.keys(solved).filter((k) => k.startsWith(`${level}:build:b-${t.id}-`)).length;
  const order = topicsOf(level)
    .map((t, i) => ({ t, i, n: count(t) }))
    .sort((a, b) => Number(shown(a.t)) - Number(shown(b.t)) || a.n - b.n || a.i - b.i);
  return Array.from({ length: size }, (_, i) => `b-${order[i % order.length].t.id}-${round * 10 + i + 1}`);
}

/** 시험용 */
export const sampleBuilds = (per: number) => TOPICS.flatMap((t) => Array.from({ length: per }, (_, i) => buildById(`b-${t.id}-${i + 1}`)!));

import { LED_RECOMMENDED_A, MOTOR, SERVO } from "./circuit/catalog";
import { type SimulationResult, simulate } from "./circuit/simulate";
import type { AnyComponent, CircuitDoc, ComponentType } from "./circuit/types";
import { TEMPLATES, doc, part, wires } from "./templates";

export interface Mission {
  id: string;
  title: string;
  goal: string;
  hint: string;
  /** 추천 예제 (templates.ts 의 id) */
  template?: string;
  /** 모범 답안. 힌트 점선과 따라 만들기에 쓴다 */
  solution(): CircuitDoc;
  check(doc: CircuitDoc, result: SimulationResult): boolean;
}

const ofType = (doc: CircuitDoc, type: ComponentType) => doc.components.filter((c) => c.type === type);
const lit = (result: SimulationResult, id: string) => (result.components[id]?.brightness ?? 0) > 0.1;
const noWarningsOn = (result: SimulationResult, id: string) =>
  !result.diagnostics.some((d) => d.level !== "info" && d.componentIds.includes(id));

/** 특정 타입 부품의 속성을 바꾼 회로를 다시 계산한다 (미션 판정용 가상 실험) */
export function simulateWith(doc: CircuitDoc, type: ComponentType, patch: Record<string, unknown>) {
  return simulate({
    wires: doc.wires,
    components: doc.components.map((c) =>
      c.type === type ? ({ ...c, properties: { ...c.properties, ...patch } } as AnyComponent) : c,
    ),
  });
}

/** 스위치·버튼을 모두 켠(true) 또는 끈(false) 회로 */
export function withSwitches(doc: CircuitDoc, closed: boolean) {
  return simulate({
    wires: doc.wires,
    components: doc.components.map((c) =>
      c.type === "slideSwitch"
        ? ({ ...c, properties: { on: closed } } as AnyComponent)
        : c.type === "pushButton"
          ? ({ ...c, properties: { pressed: closed } } as AnyComponent)
          : c,
    ),
  });
}

const template = (id: string) => TEMPLATES.find((t) => t.id === id)!.build;

/** 9V · 470Ω · LED 기본 회로 */
const ledCircuit = (color: "red" | "blue") =>
  doc(
    [part("battery", "BT1", 12, 18, { voltage: 9 }), part("resistor", "R1", 23, 10, { resistance: 470 }), part("led", "LED1", 35, 10, { color })],
    wires("BT1:+ R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
  );

/** 문제 은행. 앞쪽일수록 쉽고, 5개씩 순서대로 출제된다 */
export const MISSIONS: Mission[] = [
  {
    id: "first-light",
    solution: () => ledCircuit("red"),
    title: "첫 불빛 켜기",
    goal: "배터리와 LED를 연결해 불을 켜 보세요.",
    hint: "배터리 + → LED A, LED K → 배터리 − 순서로 단자를 클릭해 이어 보세요.",
    check: (doc, r) => ofType(doc, "led").some((l) => lit(r, l.id)),
  },
  {
    id: "safe-light",
    solution: () => ledCircuit("red"),
    title: "안전한 불빛",
    goal: "저항으로 LED 전류를 5~20mA 사이로 맞추세요.",
    hint: "LED가 경고를 띄우면 진단 바의 [보호 저항 추가] 버튼을 눌러 보세요.",
    template: "flashlight",
    check: (doc, r) =>
      ofType(doc, "led").some((l) => {
        const i = r.components[l.id]?.current ?? 0;
        return i >= 0.005 && i <= LED_RECOMMENDED_A && noWarningsOn(r, l.id);
      }),
  },
  {
    id: "switch-control",
    solution: () => template("flashlight")(),
    title: "스위치로 켜고 끄기",
    goal: "슬라이드 스위치를 켜면 LED가 켜지고, 끄면 꺼지게 만드세요.",
    hint: "스위치를 LED와 같은 길(직렬)에 넣어야 해요.",
    template: "flashlight",
    check: (doc) => {
      if (ofType(doc, "slideSwitch").length === 0) return false;
      const on = withSwitches(doc, true);
      const off = withSwitches(doc, false);
      const leds = ofType(doc, "led");
      return leds.some((l) => lit(on, l.id)) && leds.every((l) => !lit(off, l.id));
    },
  },
  {
    id: "two-leds",
    solution: () => doc(
        [
          part("battery", "BT1", 10, 18, { voltage: 9 }),
          part("resistor", "R1", 22, 6, { resistance: 470 }),
          part("led", "LED1", 33, 6),
          part("resistor", "R2", 22, 14, { resistance: 470 }),
          part("led", "LED2", 33, 14, { color: "green" }),
        ],
        wires("BT1:+ R1:1", "R1:2 LED1:A", "LED1:K BT1:-", "BT1:+ R2:1", "R2:2 LED2:A", "LED2:K BT1:-"),
      ),
    title: "LED 두 개 동시에",
    goal: "LED 두 개를 경고 없이 함께 켜 보세요.",
    hint: "LED마다 저항을 하나씩 달아 나란히(병렬) 연결하면 밝기가 고르게 나와요.",
    check: (doc, r) =>
      ofType(doc, "led").filter((l) => (r.components[l.id]?.current ?? 0) >= 0.005 && noWarningsOn(r, l.id)).length >= 2,
  },
  {
    id: "dimmer",
    solution: () => template("moodlight")(),
    title: "밝기 조절 무드등",
    goal: "가변저항 노브로 LED 밝기가 바뀌게 만드세요.",
    hint: "가변저항의 1번과 W(가운데) 단자를 LED와 직렬로 연결해 보세요.",
    template: "moodlight",
    check: (doc) => {
      if (ofType(doc, "potentiometer").length === 0) return false;
      const lo = simulateWith(doc, "potentiometer", { wiper: 0.05 });
      const hi = simulateWith(doc, "potentiometer", { wiper: 0.95 });
      return ofType(doc, "led").some((l) => {
        const a = lo.components[l.id]?.current ?? 0;
        const b = hi.components[l.id]?.current ?? 0;
        return Math.max(a, b) >= 0.003 && Math.abs(a - b) > 0.002;
      });
    },
  },
  {
    id: "light-sensor",
    solution: () => doc(
        [part("battery", "BT1", 12, 18, { voltage: 9 }), part("cds", "LDR1", 23, 10, { light: 100 }), part("led", "LED1", 35, 10, { color: "yellow" })],
        wires("BT1:+ LDR1:1", "LDR1:2 LED1:A", "LED1:K BT1:-"),
      ),
    title: "빛에 반응하는 회로",
    goal: "CDS 광센서로 주변 밝기에 따라 LED 밝기가 바뀌게 만드세요.",
    hint: "CDS를 LED와 직렬로 넣고, 인스펙터에서 주변 밝기를 바꿔 보세요.",
    check: (doc) => {
      if (ofType(doc, "cds").length === 0) return false;
      const dark = simulateWith(doc, "cds", { light: 0 });
      const bright = simulateWith(doc, "cds", { light: 100 });
      return ofType(doc, "led").some(
        (l) => (bright.components[l.id]?.current ?? 0) - (dark.components[l.id]?.current ?? 0) > 0.002,
      );
    },
  },
  {
    id: "mini-fan",
    solution: () => doc([part("battery", "BT1", 12, 18, { voltage: 6 }), part("dcMotor", "M1", 30, 12)], wires("BT1:+ M1:+", "M1:- BT1:-")),
    title: "미니 선풍기",
    goal: "DC 모터를 정격 전압(3~6V)으로 돌려 보세요.",
    hint: "9V는 모터에 너무 높아요. 3V나 6V 배터리를 골라 보세요.",
    template: "fan",
    check: (doc, r) =>
      ofType(doc, "dcMotor").some((m) => {
        const v = Math.abs(r.components[m.id]?.voltage ?? 0);
        return v >= MOTOR.ratedMinV && v <= MOTOR.ratedMaxV * MOTOR.overVoltageFactor;
      }),
  },
  {
    id: "buzzer",
    solution: () => doc([part("battery", "BT1", 12, 18, { voltage: 6 }), part("buzzer", "BZ1", 30, 12)], wires("BT1:+ BZ1:+", "BZ1:- BT1:-")),
    title: "부저 울리기",
    goal: "배터리에 피에조 부저를 연결해 소리를 내 보세요.",
    hint: "부저는 방향이 있어요. + 단자를 배터리 + 쪽으로!",
    template: "doorbell",
    check: (doc) => {
      const pressed = withSwitches(doc, true);
      return ofType(doc, "buzzer").some((b) => pressed.components[b.id]?.sounding);
    },
  },
  {
    id: "servo",
    solution: () => template("feeder")(),
    title: "급식기 뚜껑 서보",
    goal: "서보 모터에 알맞은 전원(4.8~6V)을 연결하세요.",
    hint: "서보에는 6V 배터리가 딱 맞아요. 9V는 서보를 망가뜨릴 수 있어요.",
    template: "feeder",
    check: (doc, r) =>
      ofType(doc, "servo").some((s) => {
        const v = r.components[s.id]?.voltage ?? 0;
        return v >= SERVO.minV && v <= SERVO.maxV;
      }),
  },
  {
    id: "fuse",
    solution: () => doc([part("battery", "BT1", 12, 18, { voltage: 9 }), part("fuse", "F1", 28, 10, { rating: 0.5 })], wires("BT1:+ F1:1", "F1:2 BT1:-")),
    title: "퓨즈의 희생",
    goal: "일부러 과전류를 흘려 퓨즈가 회로를 지키는 모습을 관찰하세요.",
    hint: "퓨즈 하나만 배터리 양 끝에 연결해 보세요. (가상이니까 안전해요!)",
    check: (doc, r) => ofType(doc, "fuse").some((f) => r.components[f.id]?.blown),
  },
  {
    id: "blue-light",
    solution: () => ledCircuit("blue"),
    title: "파란 불빛",
    goal: "파란 LED를 경고 없이 켜 보세요.",
    hint: "파란 LED는 3V가 필요해서 3V 배터리로는 켜지지 않아요. 6V나 9V 배터리와 저항을 써 보세요.",
    check: (doc, r) =>
      doc.components.some((c) => c.type === "led" && c.properties.color === "blue" && lit(r, c.id) && noWarningsOn(r, c.id)),
  },
  {
    id: "button-light",
    solution: () => doc(
        [
          part("battery", "BT1", 12, 18, { voltage: 9 }),
          part("pushButton", "SW1", 22, 10),
          part("resistor", "R1", 32, 10, { resistance: 470 }),
          part("led", "LED1", 42, 10),
        ],
        wires("BT1:+ SW1:1", "SW1:2 R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
      ),
    title: "누르면 켜지는 불",
    goal: "푸시 버튼을 누르는 동안만 LED가 켜지게 만드세요.",
    hint: "버튼은 스위치처럼 LED와 같은 길(직렬)에 넣어요. 회로판의 빨간 버튼을 눌러 확인해 보세요.",
    check: (doc) => {
      if (ofType(doc, "pushButton").length === 0) return false;
      const on = withSwitches(doc, true);
      const off = withSwitches(doc, false);
      const leds = ofType(doc, "led");
      return leds.some((l) => lit(on, l.id)) && leds.every((l) => !lit(off, l.id));
    },
  },
  {
    id: "fan-switch",
    solution: () => template("fan")(),
    title: "스위치 선풍기",
    goal: "슬라이드 스위치로 DC 모터를 켜고 끌 수 있게 만드세요.",
    hint: "배터리 + → 스위치 → 모터 → 배터리 − 순서예요.",
    template: "fan",
    check: (doc) => {
      if (ofType(doc, "slideSwitch").length === 0) return false;
      const on = withSwitches(doc, true);
      const off = withSwitches(doc, false);
      const motors = ofType(doc, "dcMotor");
      return motors.some((m) => (on.components[m.id]?.speed ?? 0) > 0.3) && motors.every((m) => (off.components[m.id]?.speed ?? 0) < 0.05);
    },
  },
];

export const MISSION_SET_SIZE = 5;

/** 출제 순서 (쉬운 것부터) */
export const MISSION_ORDER = [
  "first-light",
  "mini-fan",
  "buzzer",
  "safe-light",
  "switch-control",
  "blue-light",
  "button-light",
  "fan-switch",
  "two-leds",
  "dimmer",
  "light-sensor",
  "servo",
  "fuse",
] as const;

/** 견습 메이커가 한 개씩 푸는 쉬운 미션 */
export const SINGLE_MISSION_ORDER = ["first-light", "mini-fan", "buzzer", "safe-light", "switch-control", "button-light", "fan-switch", "blue-light"] as const;

export const missionById = (id: string) => MISSIONS.find((m) => m.id === id);

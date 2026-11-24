import { CATALOG } from "./circuit/catalog";
import type { AnyComponent, CircuitDoc, ComponentType, PartProperties, Wire } from "./circuit/types";
import { SMART_LOCK_STEPS } from "./smartDoorLock";

export interface Template {
  id: string;
  title: string;
  description: string;
  emoji: string;
  build(): CircuitDoc;
}

export function part<T extends ComponentType>(
  type: T,
  id: string,
  x: number,
  y: number,
  props: Partial<PartProperties[T]> = {},
): AnyComponent {
  return { id, type, x, y, rot: 0, properties: { ...CATALOG[type].defaults, ...props } } as AnyComponent;
}

/** "BT1:+ SW1:1" 형식 */
export function wires(...pairs: string[]): Wire[] {
  return pairs.map((p, i) => {
    const [from, to] = p.split(" ").map((s) => {
      const [component, terminal] = s.split(":");
      return { component, terminal };
    });
    return { id: `w${i + 1}`, from, to };
  });
}

export const doc = (components: AnyComponent[], w: Wire[]): CircuitDoc => ({ schemaVersion: 3, components, wires: w });

export const TEMPLATES: Template[] = [
  {
    id: "flashlight",
    title: "손전등",
    emoji: "🔦",
    description: "9V 배터리 · 스위치 · 470Ω 저항 · LED",
    build: () =>
      doc(
        [
          part("battery", "BT1", 12, 18, { voltage: 9 }),
          part("slideSwitch", "SW1", 22, 10),
          part("resistor", "R1", 32, 10, { resistance: 470 }),
          part("led", "LED1", 42, 10, { color: "white" }),
        ],
        wires("BT1:+ SW1:1", "SW1:2 R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
      ),
  },
  {
    id: "moodlight",
    title: "밝기 조절 무드등",
    emoji: "🌙",
    description: "가변저항 노브로 LED 밝기를 바꿔요",
    build: () =>
      doc(
        [
          part("battery", "BT1", 12, 18, { voltage: 9 }),
          part("resistor", "R1", 20, 10, { resistance: 390 }),
          part("potentiometer", "RV1", 30, 10, { total: 1000, wiper: 0.5 }),
          part("led", "LED1", 40, 14, { color: "yellow" }),
        ],
        wires("BT1:+ R1:1", "R1:2 RV1:1", "RV1:W LED1:A", "LED1:K BT1:-"),
      ),
  },
  {
    id: "fan",
    title: "미니 선풍기",
    emoji: "🌀",
    description: "6V 배터리로 DC 모터를 돌려요",
    build: () =>
      doc(
        [part("battery", "BT1", 12, 18, { voltage: 6 }), part("slideSwitch", "SW1", 22, 10), part("dcMotor", "M1", 32, 16)],
        wires("BT1:+ SW1:1", "SW1:2 M1:+", "M1:- BT1:-"),
      ),
  },
  {
    id: "doorbell",
    title: "초인종",
    emoji: "🔔",
    description: "버튼을 누르는 동안 부저가 울려요",
    build: () =>
      doc(
        [part("battery", "BT1", 12, 18, { voltage: 6 }), part("pushButton", "SW1", 22, 10), part("buzzer", "BZ1", 32, 16)],
        wires("BT1:+ SW1:1", "SW1:2 BZ1:+", "BZ1:- BT1:-"),
      ),
  },
  {
    id: "feeder",
    title: "급식기 뚜껑",
    emoji: "🐟",
    description: "스위치로 서보 모터 전원을 켜고 각도를 조절해요",
    build: () =>
      doc(
        [part("battery", "BT1", 12, 18, { voltage: 6 }), part("slideSwitch", "SW1", 22, 10), part("servo", "SV1", 34, 14)],
        wires("BT1:+ SW1:1", "SW1:2 SV1:V+", "SV1:GND BT1:-"),
      ),
  },
  {
    id: "controller",
    title: "외부 기기 컨트롤러",
    emoji: "🎛️",
    description: "퓨즈·역접보호·2단 출력제어·단자대(TB1)로 외부 기기를 구동해요",
    build: () =>
      doc(
        [
          part("battery", "BT1", 3, 20, { voltage: 6 }),
          part("fuse", "F1", 3, 11, { rating: 1 }),
          part("diode", "D1", 10, 11),
          part("toggleSwitch", "SW1", 17, 11, { on: true }),
          part("resistor", "R1", 17, 3, { resistance: 330 }),
          part("potentiometer", "RV1", 25, 2, { total: 1000, wiper: 0.2 }),
          part("led", "LED1", 34, 3, { color: "green" }),
          part("selectorSwitch", "SS1", 24, 10, { position: 1 }),
          part("resistor", "R2", 30, 15, { resistance: 10, ratedW: 5 }),
          part("voltmeter", "VM1", 24, 20),
          part("terminalBlock", "TB1", 36, 10, { loadOhms: 0 }),
          part("dcMotor", "M1", 43, 10),
        ],
        wires(
          "BT1:+ F1:1",
          "F1:2 D1:A",
          "D1:K SW1:1",
          "SW1:2 R1:1",
          "R1:2 RV1:1",
          "RV1:W LED1:A",
          "LED1:K BT1:-",
          "SW1:2 SS1:COM",
          "SS1:1 TB1:IN+",
          "SS1:2 R2:1",
          "R2:2 TB1:IN+",
          "TB1:IN- BT1:-",
          "TB1:IN+ VM1:+",
          "VM1:- BT1:-",
          "TB1:OUT+ M1:+",
          "M1:- TB1:OUT-",
        ),
      ),
  },
  ...SMART_LOCK_STEPS.map((stage) => ({
    id: stage.id,
    title: `스마트 도어락 ${stage.shortTitle}`,
    emoji: "🔐",
    description: stage.goal,
    build: () => stage.build("locked"),
  })),
];

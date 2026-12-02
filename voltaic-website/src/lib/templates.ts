import { CATALOG } from "./circuit/catalog";
import type { AnyComponent, CircuitDoc, ComponentType, PartProperties, Wire } from "./circuit/types";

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
];

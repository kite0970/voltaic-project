import type { CircuitDoc } from "./circuit/types";
import type { LevelId } from "./levels";
import { doc, part, wires } from "./templates";

/**
 * 회로 광장: 다른 사람이 만든 회로를 보고 열어 보거나 따라 만든다.
 * tutorial = 전문가가 배우는 사람을 위해 만든 도면, lab = 중급자의 실험 회로, reference = 실무 레퍼런스
 */
export type PostSection = "tutorial" | "lab" | "reference";

export interface Post {
  id: string;
  title: string;
  author: string;
  authorLevel: LevelId;
  section: PostSection;
  description: string;
  doc: CircuitDoc;
  likes: number;
  remixes: number;
  createdAt: string;
  /** 이 기기에서 올린 회로 */
  mine?: boolean;
}

export const SECTIONS: { id: PostSection; label: string; hint: string }[] = [
  { id: "tutorial", label: "따라 만들기 도면", hint: "전문가가 배우는 사람을 위해 단계별로 그린 도면이에요" },
  { id: "lab", label: "실험실", hint: "중급자들이 이것저것 바꿔 본 실험 회로예요" },
  { id: "reference", label: "실무 레퍼런스", hint: "보호 회로·정격까지 챙긴 실제 제작용 회로예요" },
];

const post = (p: Omit<Post, "createdAt">, createdAt: string): Post => ({ ...p, createdAt });

export const SEED_POSTS: Post[] = [
  post(
    {
      id: "seed-led-resistor",
      title: "LED 저항 고르는 법 (9V 기준)",
      author: "회로장인",
      authorLevel: "pro",
      section: "tutorial",
      description: "(9V − 2.0V) ÷ 15mA = 467Ω → 살 수 있는 표준값 470Ω. 따라 만든 뒤 LED 전류가 15mA 근처인지 확인해 보세요.",
      doc: doc(
        [part("battery", "BT1", 12, 18, { voltage: 9 }), part("resistor", "R1", 23, 10, { resistance: 470 }), part("led", "LED1", 35, 10)],
        wires("BT1:+ R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
      ),
      likes: 128,
      remixes: 54,
    },
    "2026-09-02",
  ),
  post(
    {
      id: "seed-meters",
      title: "전류계·전압계 제대로 대는 법",
      author: "측정하는곰",
      authorLevel: "pro",
      section: "tutorial",
      description: "전류계는 길 중간(직렬), 전압계는 부품 양 끝(병렬). 6V ÷ 1kΩ = 6mA, 저항 양 끝 전압은 거의 6V가 나와야 정상이에요.",
      doc: doc(
        [
          part("battery", "BT1", 8, 18, { voltage: 6 }),
          part("ammeter", "AM1", 17, 5),
          part("resistor", "R1", 30, 7, { resistance: 1000 }),
          part("voltmeter", "VM1", 30, 14),
        ],
        wires("BT1:+ AM1:+", "AM1:- R1:1", "R1:2 BT1:-", "R1:1 VM1:+", "VM1:- R1:2"),
      ),
      likes: 96,
      remixes: 31,
    },
    "2026-09-15",
  ),
  post(
    {
      id: "seed-parallel-leds",
      title: "LED 두 개 병렬, 저항은 따로",
      author: "회로장인",
      authorLevel: "pro",
      section: "tutorial",
      description: "저항 하나를 같이 쓰면 색마다 Vf가 달라 한쪽만 밝아져요. LED마다 저항을 따로 다는 게 정석이에요.",
      doc: doc(
        [
          part("battery", "BT1", 10, 18, { voltage: 9 }),
          part("resistor", "R1", 22, 6, { resistance: 470 }),
          part("led", "LED1", 33, 6),
          part("resistor", "R2", 22, 14, { resistance: 470 }),
          part("led", "LED2", 33, 14, { color: "green" }),
        ],
        wires("BT1:+ R1:1", "R1:2 LED1:A", "LED1:K BT1:-", "BT1:+ R2:1", "R2:2 LED2:A", "LED2:K BT1:-"),
      ),
      likes: 74,
      remixes: 22,
    },
    "2026-10-01",
  ),
  post(
    {
      id: "seed-diode-guard",
      title: "다이오드로 배터리 거꾸로 꽂기 실험",
      author: "실험맨",
      authorLevel: "maker",
      section: "lab",
      description: "BT1의 +와 − 전선을 서로 바꿔 끼워 보세요. 다이오드가 막아서 LED가 안전해요. 다이오드를 빼면 어떻게 될까요?",
      doc: doc(
        [
          part("battery", "BT1", 10, 18, { voltage: 9 }),
          part("diode", "D1", 18, 10),
          part("resistor", "R1", 28, 10, { resistance: 470 }),
          part("led", "LED1", 38, 10),
        ],
        wires("BT1:+ D1:A", "D1:K R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
      ),
      likes: 41,
      remixes: 17,
    },
    "2026-10-12",
  ),
  post(
    {
      id: "seed-lamps-series",
      title: "꼬마전구 두 개를 직렬로 이으면?",
      author: "전구수집가",
      authorLevel: "maker",
      section: "lab",
      description: "6V에 2.5V 전구 두 개를 직렬로. 한 개씩 나눠 가지니 딱 맞아요. 3V로 바꾸면 어떻게 될지 실험해 보세요.",
      doc: doc(
        [part("battery", "BT1", 12, 18, { voltage: 6 }), part("lamp", "L1", 21, 6), part("lamp", "L2", 32, 6)],
        wires("BT1:+ L1:1", "L1:2 L2:1", "L2:2 BT1:-"),
      ),
      likes: 33,
      remixes: 12,
    },
    "2026-10-20",
  ),
  post(
    {
      id: "seed-sun-sensor",
      title: "CDS로 밝기 따라 변하는 등",
      author: "빛조각",
      authorLevel: "maker",
      section: "lab",
      description: "CDS를 LED와 직렬로. 주변 밝기 슬라이더를 움직이면 LED 밝기가 따라 변해요.",
      doc: doc(
        [
          part("battery", "BT1", 12, 18, { voltage: 9 }),
          part("cds", "LDR1", 23, 10, { light: 100 }),
          part("led", "LED1", 35, 10, { color: "yellow" }),
        ],
        wires("BT1:+ LDR1:1", "LDR1:2 LED1:A", "LED1:K BT1:-"),
      ),
      likes: 28,
      remixes: 9,
    },
    "2026-10-27",
  ),
  post(
    {
      id: "seed-mc-start",
      title: "DC 24V 부하 기동반 (MC 자기유지 · THR · 비상정지)",
      author: "제어설계팀",
      authorLevel: "pro",
      section: "reference",
      description:
        "CB1 2A → EMS1 → PB2(정지, b) → PB1(기동, a) ∥ MC1 13-14 → THR1 95-96 → MC1 코일. 주회로 MC1 1-2 → THR1(1A) → 부하 48Ω(0.5A). 운전 GL은 부하 측, 정지 RL은 MC1 21-22.",
      doc: doc(
        [
          part("battery", "BT1", 2, 17, { voltage: 24 }),
          part("breaker", "CB1", 3, 6, { rating: 2 }),
          part("emergencyStop", "EMS1", 10, 1),
          part("pushButton", "PB2", 17, 2, { nc: true }),
          part("pushButton", "PB1", 24, 2),
          part("thermalRelay", "THR1", 31, 9, { setting: 1 }),
          part("contactor", "MC1", 21, 11),
          part("resistor", "R1", 38, 16, { resistance: 48, ratedW: 25 }),
          part("pilotLamp", "PL1", 38, 11, { color: "green", ratedV: 24 }),
          part("pilotLamp", "PL2", 38, 3, { color: "red", ratedV: 24 }),
        ],
        wires(
          "BT1:+ CB1:1",
          "CB1:2 EMS1:1",
          "EMS1:2 PB2:1",
          "PB2:2 PB1:1",
          "PB1:2 THR1:95",
          "THR1:96 MC1:A1",
          "MC1:A2 BT1:-",
          "PB2:2 MC1:13",
          "MC1:14 PB1:2",
          "CB1:2 MC1:1",
          "MC1:2 THR1:1",
          "THR1:2 R1:1",
          "R1:2 BT1:-",
          "PL1:1 THR1:2",
          "PL1:2 BT1:-",
          "CB1:2 MC1:21",
          "MC1:22 PL2:1",
          "PL2:2 BT1:-",
        ),
      ),
      likes: 0,
      remixes: 0,
    },
    "2026-10-30",
  ),
  post(
    {
      id: "seed-indicator",
      title: "DC 9V 전원 표시 회로 (퓨즈·역접 보호)",
      author: "회로설계팀",
      authorLevel: "pro",
      section: "reference",
      description: "F1 0.5A → D1 1N4007(역접 보호) → SW1 → R1 470Ω → LED1(GN). I_LED ≈ 12.7mA, P_R1 ≈ 76mW (1/4W 정격의 30%).",
      doc: doc(
        [
          part("battery", "BT1", 6, 18, { voltage: 9 }),
          part("fuse", "F1", 13, 8, { rating: 0.5 }),
          part("diode", "D1", 21, 8),
          part("slideSwitch", "SW1", 29, 8),
          part("resistor", "R1", 37, 8, { resistance: 470 }),
          part("led", "LED1", 38, 17, { color: "green" }),
        ],
        wires("BT1:+ F1:1", "F1:2 D1:A", "D1:K SW1:1", "SW1:2 R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
      ),
      likes: 112,
      remixes: 40,
    },
    "2026-09-20",
  ),
  post(
    {
      id: "seed-servo-power",
      title: "DC 6V 서보 전원부",
      author: "회로설계팀",
      authorLevel: "pro",
      section: "reference",
      description: "F1 1A → SW1 → SV1 V+. 서보 정격 4.8~6V, 정지 전류 기준. SIG는 PWM(50Hz, 1~2ms) 신호원에 별도 결선.",
      doc: doc(
        [
          part("battery", "BT1", 8, 18, { voltage: 6 }),
          part("fuse", "F1", 17, 9, { rating: 1 }),
          part("slideSwitch", "SW1", 26, 9),
          part("servo", "SV1", 36, 14),
        ],
        wires("BT1:+ F1:1", "F1:2 SW1:1", "SW1:2 SV1:V+", "SV1:GND BT1:-"),
      ),
      likes: 57,
      remixes: 19,
    },
    "2026-10-05",
  ),
  post(
    {
      id: "seed-ext-controller",
      title: "외부 기기 연결용 다목적 DC 컨트롤러 (단자대 출력·2단 속도·상태 조광)",
      author: "제어설계팀",
      authorLevel: "pro",
      section: "reference",
      description:
        "BT1(6V) → F1(1A 퓨즈) → D1(1N4007 역접 보호) → SW1(주 전원). 상태 표시 채널: R1(330Ω)+RV1(1kΩ 조광)+LED1(녹색). 주 출력 채널: SS1(1단 정격 5.0V 직결 / 2단 R2 10Ω 5W 경유 3.4V 저속) → TB1(스크류 단자대) → 외부 기기(M1 모터) + VM1(출력 전압계).",
      doc: doc(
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
      likes: 89,
      remixes: 34,
    },
    "2026-11-18",
  ),
];

/** 공유 링크용: 회로를 URL 해시에 넣을 수 있는 문자열로 */
export function encodeCircuit(d: CircuitDoc): string {
  const bytes = new TextEncoder().encode(JSON.stringify(d));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeCircuit(text: string): CircuitDoc | null {
  try {
    const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as CircuitDoc;
    return isCircuitDoc(d) ? d : null;
  } catch {
    return null;
  }
}

export function isCircuitDoc(d: unknown): d is CircuitDoc {
  const c = d as CircuitDoc;
  return !!c && c.schemaVersion === 3 && Array.isArray(c.components) && Array.isArray(c.wires);
}

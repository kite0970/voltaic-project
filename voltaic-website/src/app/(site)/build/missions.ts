import type { FCircuit, FPart, FType, FWire, Term } from "../../design/freeCircuit";

export type MissionLevel = "기초" | "중급" | "상급";

export const MISSION_LEVELS: readonly MissionLevel[] = ["기초", "중급", "상급"] as const;

export type MissionPartInfo = { id: string; name: string; spec: string };

export type Mission = {
  id: string;
  no: number;
  level: MissionLevel;
  min: number;
  title: string;
  sub: string;
  principle: string;
  steps: string[];
  finish: string;
  volts: number[];
  ohms?: { ids: string[]; options: number[] };
  pot?: string;
  light?: string;
  parts: MissionPartInfo[];
  circuit: FCircuit;
};

type PartSpec = { id: string; type: FType; name: string; spec: string; extra?: Partial<FPart> };

const spec = {
  r: (id: string, ohms: number, name = "저항"): PartSpec => ({
    id,
    type: "resistor",
    name,
    spec: `${ohms >= 1000 ? `${ohms / 1000}kΩ` : `${ohms}Ω`}, 1/4W`,
    extra: { ohms },
  }),
  led: (id: string, name = "LED"): PartSpec => ({ id, type: "led", name, spec: "5mm LED" }),
  sw: (id = "SW1"): PartSpec => ({ id, type: "switch", name: "슬라이드 스위치", spec: "회로를 열고 닫는 접점", extra: { on: false } }),
  pb: (id = "PB1"): PartSpec => ({ id, type: "push", name: "택트 스위치", spec: "누르는 동안만 닫히는 접점", extra: { on: false } }),
  am: (id = "AM1"): PartSpec => ({ id, type: "ammeter", name: "전류계", spec: "직렬로 연결해 전류 측정" }),
  lamp: (id = "LP1"): PartSpec => ({ id, type: "lamp", name: "꼬마전구", spec: "3V 학습용" }),
  motor: (id = "M1"): PartSpec => ({ id, type: "motor", name: "DC 모터", spec: "130 타입, 3V에서 6V" }),
  diode: (id = "D1"): PartSpec => ({ id, type: "diode", name: "다이오드", spec: "1N4007, +에서 - 방향" }),
  pot: (id = "VR1"): PartSpec => ({ id, type: "resistor", name: "가변저항", spec: "돌려서 바꾸는 저항, 100Ω에서 10kΩ", extra: { look: "potentiometer", ohms: 1000 } }),
  cds: (id = "CDS1"): PartSpec => ({ id, type: "cds", name: "빛 센서(CDS)", spec: "밝으면 저항이 작아짐", extra: { light: 1 } }),
  bz: (id = "BZ1"): PartSpec => ({ id, type: "buzzer", name: "부저", spec: "액티브형, 3V에서 5V" }),
  fuse: (id = "F1"): PartSpec => ({ id, type: "fuse", name: "퓨즈", spec: "1A, 과전류 보호" }),
  cap: (id = "C1"): PartSpec => ({ id, type: "capacitor", name: "콘덴서", spec: "전해형 100µF, 극성 있음", extra: { vc: 0 } }),
  relay: (id = "K1"): PartSpec => ({ id, type: "relay", name: "릴레이", spec: "코일 저전압 학습용" }),
  servo: (id = "SV1"): PartSpec => ({ id, type: "servo", name: "서보 모터", spec: "VCC, GND, 신호(SIG) 단자" }),
};

const parseEndpoint = (token: string): { p: string; t: Term } => {
  if (token === "BAT+") return { p: "BT1", t: "b" };
  if (token === "BAT-") return { p: "BT1", t: "a" };
  const [p, suffix] = token.split("_");
  const t: Term = suffix === "R" || suffix === "K" || suffix === "V" ? "b" : suffix === "SIG" ? "c" : "a";
  return { p, t: p.startsWith("SV") && suffix === "G" ? "a" : t };
};

const LAYOUTS: Record<number, [number, number, number][]> = {
  1: [[520, 240, 0]],
  2: [[440, 240, 0], [760, 360, 90]],
  3: [[400, 240, 0], [600, 240, 0], [800, 360, 90]],
  4: [[360, 240, 0], [520, 240, 0], [680, 240, 0], [840, 360, 90]],
  5: [[360, 240, 0], [520, 240, 0], [680, 240, 0], [840, 360, 90], [600, 480, 180]],
};

function buildCircuit(specs: PartSpec[], edges: [string, string][], volts: number, place?: Record<string, [number, number, number]>): FCircuit {
  const slots = LAYOUTS[specs.length];
  const parts: FPart[] = [
    { id: "BT1", type: "battery", x: 160, y: 360, rot: 270, volts },
    ...specs.map((s, i) => {
      const [x, y, rot] = place?.[s.id] ?? slots[i];
      return { id: s.id, type: s.type, x, y, rot, ...s.extra };
    }),
  ];
  const wires: FWire[] = edges.map(([a, b], i) => ({
    id: `m${i + 1}`,
    a: parseEndpoint(a),
    b: parseEndpoint(b),
    routed: true,
  }));
  return { parts, wires };
}

type MissionDraft = {
  id: string;
  no: number;
  level: MissionLevel;
  min: number;
  title: string;
  sub: string;
  principle: string;
  specs: PartSpec[];
  edges: [string, string][];
  place?: Record<string, [number, number, number]>;
  steps: string[];
  finish: string;
  volts: number[];
  v?: number;
  ohms?: { ids: string[]; options: number[] };
  pot?: string;
  light?: string;
};

function defineMission(draft: MissionDraft): Mission {
  const v = draft.v ?? draft.volts[draft.volts.length - 1];
  const { specs, edges, place, v: _v, ...rest } = draft;
  void _v;
  if (draft.steps.length !== edges.length) throw new Error(`${draft.id}: 연결 안내와 전선 수가 다릅니다`);
  return {
    ...rest,
    parts: [...specs.map((s) => ({ id: s.id, name: s.name, spec: s.spec })), { id: "BT1", name: "건전지", spec: `${v}V` }],
    circuit: buildCircuit(specs, edges, v, place),
  };
}

export const MISSIONS: Mission[] = [
  defineMission({
    id: "b1",
    no: 1,
    level: "기초",
    min: 10,
    title: "LED 조명 만들기",
    sub: "저항과 LED로 닫힌 회로를 완성합니다",
    principle: "전류는 건전지 +극에서 출발해 저항과 LED를 지나 -극으로 돌아옵니다. 길이 한 바퀴로 닫히면 LED가 켜집니다.",
    specs: [spec.r("R1", 330), spec.led("LED1"), spec.sw()],
    edges: [["BAT+", "R1_L"], ["R1_R", "LED1_A"], ["LED1_K", "SW1_L"], ["SW1_R", "BAT-"]],
    steps: [
      "건전지 +극을 330Ω 저항에 연결하십시오.",
      "저항의 반대쪽을 LED 긴 다리(+)에 연결하십시오.",
      "LED 짧은 다리(-)를 스위치에 연결하십시오.",
      "스위치의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누르고 스위치를 닫아 LED가 켜지는지 확인하십시오.",
    volts: [3, 6, 9],
  }),
  defineMission({
    id: "b2",
    no: 2,
    level: "기초",
    min: 15,
    title: "버튼으로 LED 켜기",
    sub: "누르는 동안만 닫히는 버튼 회로",
    principle: "택트 스위치는 평소에 열려 있습니다. 회로를 실행한 뒤 버튼을 누르면 접점이 닫혀 전류가 흐르고, 놓으면 다시 멈춥니다.",
    specs: [spec.pb(), spec.r("R1", 330), spec.led("LED1")],
    edges: [["BAT+", "PB1_L"], ["PB1_R", "R1_L"], ["R1_R", "LED1_A"], ["LED1_K", "BAT-"]],
    steps: [
      "건전지 +극을 택트 스위치의 한쪽 단자에 연결하십시오.",
      "택트 스위치의 반대쪽 단자를 저항에 연결하십시오.",
      "저항의 반대쪽을 LED 긴 다리(+)에 연결하십시오.",
      "LED 짧은 다리(-)를 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누른 뒤 택트 스위치를 누르고 놓으며 LED가 켜지고 꺼지는지 확인하십시오.",
    volts: [3, 6, 9],
  }),
  defineMission({
    id: "b3",
    no: 3,
    level: "기초",
    min: 15,
    title: "직렬 회로 이해하기",
    sub: "두 LED가 하나의 전류 경로를 나눠 씁니다",
    principle: "직렬 회로에는 전류가 흐르는 길이 하나뿐입니다. LED 사이 전선이나 스위치가 열리면 회로 전체의 전류가 멈춰 두 LED가 모두 꺼집니다.",
    specs: [spec.r("R1", 220), spec.led("LED1", "LED 1"), spec.led("LED2", "LED 2"), spec.sw()],
    edges: [["BAT+", "R1_L"], ["R1_R", "LED1_A"], ["LED1_K", "LED2_A"], ["LED2_K", "SW1_L"], ["SW1_R", "BAT-"]],
    steps: [
      "건전지 +극을 220Ω 저항에 연결하십시오.",
      "저항을 첫 번째 LED의 긴 다리(+)에 연결하십시오.",
      "첫 번째 LED의 짧은 다리를 두 번째 LED의 긴 다리에 연결하십시오.",
      "두 번째 LED의 짧은 다리를 스위치에 연결하십시오.",
      "스위치의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누르고 스위치를 닫아 두 LED가 함께 켜지는지, 스위치를 열면 함께 꺼지는지 확인하십시오.",
    volts: [6, 9],
  }),
  defineMission({
    id: "b4",
    no: 4,
    level: "기초",
    min: 10,
    title: "저항과 전류 비교하기",
    sub: "전류계를 넣고 저항값에 따른 전류를 비교합니다",
    principle: "전류계는 회로에 직렬로 연결합니다. 전압을 그대로 두고 저항을 바꾸면 전류계 값이 달라집니다. 이것이 옴의 법칙입니다.",
    specs: [spec.r("R1", 330), spec.led("LED1"), spec.am(), spec.sw()],
    edges: [["BAT+", "R1_L"], ["R1_R", "LED1_A"], ["LED1_K", "AM1_L"], ["AM1_R", "SW1_L"], ["SW1_R", "BAT-"]],
    steps: [
      "건전지 +극을 저항에 연결하십시오.",
      "저항의 반대쪽을 LED 긴 다리(+)에 연결하십시오.",
      "LED 짧은 다리(-)를 전류계 +단자에 연결하십시오.",
      "전류계 -단자를 스위치에 연결하십시오.",
      "스위치의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 눌러 전류를 읽고, PB2로 멈춘 뒤 저항을 1kΩ으로 바꾸어 다시 실행해 비교하십시오.",
    volts: [3, 6, 9],
    ohms: { ids: ["R1"], options: [220, 330, 1000] },
  }),
  defineMission({
    id: "b6",
    no: 5,
    level: "기초",
    min: 10,
    title: "꼬마전구 켜기",
    sub: "3V 전원과 슬라이드 스위치로 꼬마전구를 켭니다",
    principle: "꼬마전구는 LED와 달리 극성이 없는 부하입니다. 정격에 맞는 3V로 연결하고 스위치를 열고 닫으며 빛이 바뀌는지 확인합니다.",
    specs: [spec.sw(), spec.lamp()],
    edges: [["BAT+", "SW1_L"], ["SW1_R", "LP1_L"], ["LP1_R", "BAT-"]],
    steps: [
      "3V 건전지 +극을 슬라이드 스위치에 연결하십시오.",
      "스위치의 반대쪽을 꼬마전구 한쪽 단자에 연결하십시오.",
      "꼬마전구의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 눌러 꼬마전구가 켜지는지 확인하고, 스위치를 열어 꺼지는지 확인하십시오.",
    volts: [3, 6],
    v: 3,
  }),
  defineMission({
    id: "b7",
    no: 6,
    level: "기초",
    min: 10,
    title: "DC 모터 돌리기",
    sub: "모터 회로를 연결하고 스위치로 멈춥니다",
    principle: "DC 모터는 전기 에너지를 회전 운동으로 바꿉니다. 정격 범위의 3V로 실행하고, 스위치를 열면 회전과 전류가 함께 멈추는지 확인합니다.",
    specs: [spec.sw(), spec.motor()],
    edges: [["BAT+", "SW1_L"], ["SW1_R", "M1_L"], ["M1_R", "BAT-"]],
    steps: [
      "3V 건전지 +극을 스위치에 연결하십시오.",
      "스위치의 반대쪽을 모터 한쪽 단자에 연결하십시오.",
      "모터의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 눌러 모터가 도는지 확인하고, 스위치를 열어 멈추십시오.",
    volts: [3, 6],
    v: 3,
  }),
  defineMission({
    id: "b8",
    no: 7,
    level: "기초",
    min: 10,
    title: "다이오드 방향 확인하기",
    sub: "다이오드와 LED의 극성을 도면에서 구분합니다",
    principle: "다이오드는 +(애노드)에서 -(캐소드) 방향으로만 전류가 흐르는 부품입니다. 저항과 LED를 포함한 직렬 회로에서 다이오드의 방향 표시를 확인합니다.",
    specs: [spec.diode(), spec.r("R1", 330), spec.led("LED1"), spec.sw()],
    edges: [["BAT+", "D1_A"], ["D1_K", "R1_L"], ["R1_R", "LED1_A"], ["LED1_K", "SW1_L"], ["SW1_R", "BAT-"]],
    steps: [
      "건전지 +극을 다이오드 +(애노드)에 연결하십시오.",
      "다이오드 -(캐소드)를 저항에 연결하십시오.",
      "저항의 반대쪽을 LED 긴 다리(+)에 연결하십시오.",
      "LED 짧은 다리(-)를 스위치에 연결하십시오.",
      "스위치의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누르고 스위치를 닫아 다이오드의 + → - 방향으로 전류가 흐르는지 확인하십시오. 다이오드를 돌려 거꾸로 넣으면 LED가 꺼집니다.",
    volts: [6, 9],
  }),
  defineMission({
    id: "b9",
    no: 8,
    level: "중급",
    min: 15,
    title: "가변저항으로 LED 밝기 조절",
    sub: "저항을 바꾸어 전류와 밝기의 차이를 비교합니다",
    principle: "가변저항을 크게 하면 회로 전류가 줄어 LED가 어두워집니다. 저항과 전류의 관계를 옴의 법칙으로 확인합니다.",
    specs: [spec.pot(), spec.r("R1", 220, "보호 저항"), spec.led("LED1"), spec.sw()],
    edges: [["BAT+", "VR1_L"], ["VR1_R", "R1_L"], ["R1_R", "LED1_A"], ["LED1_K", "SW1_L"], ["SW1_R", "BAT-"]],
    steps: [
      "건전지 +극을 가변저항에 연결하십시오.",
      "가변저항의 반대쪽을 220Ω 보호 저항에 연결하십시오.",
      "보호 저항을 LED 긴 다리(+)에 연결하십시오.",
      "LED 짧은 다리(-)를 스위치에 연결하십시오.",
      "스위치의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누르고 스위치를 닫은 뒤, 가변저항을 돌리며 전류와 LED 밝기를 비교하십시오.",
    volts: [3, 6, 9],
    pot: "VR1",
  }),
  defineMission({
    id: "b10",
    no: 9,
    level: "중급",
    min: 20,
    title: "빛 센서 저항과 전류 비교",
    sub: "빛의 양에 따른 센서 저항 변화를 확인합니다",
    principle: "빛 센서(CDS)는 빛이 밝을 때 저항이 작고 어두울 때 커집니다. 밝기를 바꾸며 센서 저항과 직렬 회로 전류가 어떻게 달라지는지 비교합니다.",
    specs: [spec.cds(), spec.r("R1", 330, "보호 저항"), spec.led("LED1")],
    edges: [["BAT+", "CDS1_L"], ["CDS1_R", "R1_L"], ["R1_R", "LED1_A"], ["LED1_K", "BAT-"]],
    steps: [
      "건전지 +극을 빛 센서에 연결하십시오.",
      "빛 센서의 반대쪽을 330Ω 보호 저항에 연결하십시오.",
      "보호 저항을 LED 긴 다리(+)에 연결하십시오.",
      "LED 짧은 다리(-)를 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누른 뒤 빛 밝기를 바꾸며 밝을 때와 어두울 때의 전류를 비교하십시오.",
    volts: [3, 6, 9],
    v: 6,
    light: "CDS1",
  }),
  defineMission({
    id: "b11",
    no: 10,
    level: "중급",
    min: 15,
    title: "버튼으로 부저 울리기",
    sub: "누르는 동안 부저 회로가 동작합니다",
    principle: "액티브 부저는 정격 전압을 받으면 소리를 냅니다. 버튼을 누르면 회로가 닫히고 놓으면 열리는 동작을 확인합니다.",
    specs: [spec.pb(), spec.bz()],
    edges: [["BAT+", "PB1_L"], ["PB1_R", "BZ1_L"], ["BZ1_R", "BAT-"]],
    steps: [
      "건전지 +극을 택트 스위치에 연결하십시오.",
      "택트 스위치의 반대쪽을 부저 +단자에 연결하십시오.",
      "부저 -단자를 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누른 뒤 택트 스위치를 누르고 놓으며 부저가 울리고 멈추는지 확인하십시오.",
    volts: [3],
  }),
  defineMission({
    id: "b12",
    no: 11,
    level: "중급",
    min: 20,
    title: "퓨즈로 DC 모터 보호하기",
    sub: "전원과 모터 사이에 보호 경로를 만듭니다",
    principle: "퓨즈는 모터와 직렬로 연결되어 과전류가 흐를 때 회로를 끊는 보호 부품입니다. 이 작업판에서는 낮은 정격 전압에서 정상 전류 흐름을 확인합니다.",
    specs: [spec.fuse(), spec.sw(), spec.motor()],
    edges: [["BAT+", "F1_L"], ["F1_R", "SW1_L"], ["SW1_R", "M1_L"], ["M1_R", "BAT-"]],
    steps: [
      "건전지 +극을 퓨즈에 연결하십시오.",
      "퓨즈의 반대쪽을 스위치에 연결하십시오.",
      "스위치의 반대쪽을 DC 모터 한쪽 단자에 연결하십시오.",
      "모터의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "3V로 실행하고 스위치를 열어 모터가 멈추는지 확인하십시오.",
    volts: [3],
  }),
  defineMission({
    id: "b13",
    no: 12,
    level: "중급",
    min: 20,
    title: "콘덴서 충전과 LED 잔상",
    sub: "저항과 콘덴서가 만드는 짧은 충전 흐름",
    principle: "콘덴서는 전하를 저장합니다. 전원을 연결하면 충전 전류가 점차 줄어들며 LED가 서서히 어두워집니다. 충전되는 모습이 보이도록 실제보다 느리게 보여 줍니다.",
    specs: [spec.r("R1", 330), spec.led("LED1"), spec.cap(), spec.sw()],
    edges: [["BAT+", "R1_L"], ["R1_R", "LED1_A"], ["LED1_K", "C1_L"], ["C1_R", "SW1_L"], ["SW1_R", "BAT-"]],
    steps: [
      "건전지 +극을 330Ω 저항에 연결하십시오.",
      "저항의 반대쪽을 LED 긴 다리(+)에 연결하십시오.",
      "LED 짧은 다리(-)를 콘덴서 +다리에 연결하십시오.",
      "콘덴서 -다리를 스위치에 연결하십시오.",
      "스위치의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누르고 스위치를 닫아 LED가 밝게 켜졌다가 서서히 어두워지는지, 전류가 줄어드는지 확인하십시오.",
    volts: [3, 6],
    v: 6,
  }),
  defineMission({
    id: "b14",
    no: 13,
    level: "중급",
    min: 20,
    title: "두 갈래 병렬 LED 만들기",
    sub: "각 가지의 전류 경로를 따로 구성합니다",
    principle: "병렬 회로는 부품마다 따로 전류 경로를 가집니다. 각 가지에 보호 저항을 넣고 두 LED가 함께 켜지는지 확인합니다.",
    specs: [spec.r("R1", 330, "가지 1 보호 저항"), spec.led("LED1", "LED 1"), spec.r("R2", 330, "가지 2 보호 저항"), spec.led("LED2", "LED 2")],
    edges: [["BAT+", "R1_L"], ["R1_R", "LED1_A"], ["LED1_K", "BAT-"], ["BAT+", "R2_L"], ["R2_R", "LED2_A"], ["LED2_K", "BAT-"]],
    place: { R1: [400, 240, 0], LED1: [640, 240, 0], R2: [400, 480, 0], LED2: [640, 480, 0] },
    steps: [
      "건전지 +극을 첫 번째 저항에 연결하십시오.",
      "첫 번째 저항을 LED 1 긴 다리(+)에 연결하십시오.",
      "LED 1 짧은 다리(-)를 건전지 -극에 연결해 첫 번째 가지를 완성하십시오.",
      "같은 건전지 +극에 두 번째 저항을 연결하십시오.",
      "두 번째 저항을 LED 2 긴 다리(+)에 연결하십시오.",
      "LED 2 짧은 다리(-)를 건전지 -극에 연결해 두 번째 가지를 완성하십시오.",
    ],
    finish: "PB1을 눌러 두 LED가 함께 켜지는지 확인하십시오. 한 가지의 전선을 떼어도 다른 가지는 켜져 있습니다.",
    volts: [3, 6, 9],
  }),
  defineMission({
    id: "b15",
    no: 14,
    level: "중급",
    min: 20,
    title: "전류계로 꼬마전구 측정하기",
    sub: "전류계를 직렬로 넣고 부하 전류를 읽습니다",
    principle: "전류계는 부하와 직렬로 연결해 회로 전체를 흐르는 전류를 측정합니다. 꼬마전구 정격에 맞는 낮은 전압에서 측정합니다.",
    specs: [spec.lamp(), spec.am(), spec.sw()],
    edges: [["BAT+", "LP1_L"], ["LP1_R", "AM1_L"], ["AM1_R", "SW1_L"], ["SW1_R", "BAT-"]],
    steps: [
      "건전지 +극을 꼬마전구 한쪽 단자에 연결하십시오.",
      "꼬마전구의 반대쪽을 전류계 +단자에 연결하십시오.",
      "전류계 -단자를 스위치에 연결하십시오.",
      "스위치의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "3V로 실행해 전류계 값을 읽고, PB2로 정지하십시오.",
    volts: [3],
  }),
  defineMission({
    id: "b16",
    no: 15,
    level: "상급",
    min: 20,
    title: "저항 두 개와 LED 직렬 회로",
    sub: "직렬 저항이 전체 전류에 미치는 영향을 살펴봅니다",
    principle: "직렬로 이은 저항은 값이 더해져 전류를 제한합니다. 저항 한 개일 때와 두 개일 때 전류가 달라지는 것을 옴의 법칙으로 확인합니다.",
    specs: [spec.r("R1", 330, "저항 1"), spec.r("R2", 330, "저항 2"), spec.led("LED1"), spec.sw()],
    edges: [["BAT+", "R1_L"], ["R1_R", "R2_L"], ["R2_R", "LED1_A"], ["LED1_K", "SW1_L"], ["SW1_R", "BAT-"]],
    steps: [
      "건전지 +극을 첫 번째 저항에 연결하십시오.",
      "첫 번째 저항의 반대쪽을 두 번째 저항에 연결하십시오.",
      "두 번째 저항의 반대쪽을 LED 긴 다리(+)에 연결하십시오.",
      "LED 짧은 다리(-)를 스위치에 연결하십시오.",
      "스위치의 반대쪽을 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누르고 스위치를 닫아 전류를 읽은 뒤, 저항값을 바꾸어 전류를 비교하십시오.",
    volts: [6, 9],
    ohms: { ids: ["R1", "R2"], options: [220, 330, 1000] },
  }),
  defineMission({
    id: "b17",
    no: 16,
    level: "상급",
    min: 20,
    title: "버튼 모터와 전류계 연결하기",
    sub: "모터 동작과 전류를 함께 살펴봅니다",
    principle: "모터는 전기 에너지를 회전으로 바꿉니다. 전류계를 모터와 직렬로 연결하고, 버튼을 눌렀을 때 측정값이 바뀌는지 확인합니다.",
    specs: [spec.pb(), spec.motor(), spec.am()],
    edges: [["BAT+", "PB1_L"], ["PB1_R", "M1_L"], ["M1_R", "AM1_L"], ["AM1_R", "BAT-"]],
    steps: [
      "건전지 +극을 택트 스위치에 연결하십시오.",
      "택트 스위치의 반대쪽을 모터 한쪽 단자에 연결하십시오.",
      "모터의 반대쪽을 전류계 +단자에 연결하십시오.",
      "전류계 -단자를 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누른 뒤 택트 스위치를 누르고 놓으며 모터 동작과 전류를 확인하십시오.",
    volts: [3],
  }),
  defineMission({
    id: "b18",
    no: 17,
    level: "상급",
    min: 20,
    title: "릴레이 코일 작동 확인하기",
    sub: "전류가 흐를 때 코일이 동작합니다",
    principle: "릴레이 코일은 전류가 흐르면 자기장을 만들어 접점을 붙입니다. 이 저전압 회로에서 코일에 전류가 흐르는지와 전류계 값을 확인합니다.",
    specs: [spec.sw(), spec.relay(), spec.am()],
    edges: [["BAT+", "SW1_L"], ["SW1_R", "K1_L"], ["K1_R", "AM1_L"], ["AM1_R", "BAT-"]],
    steps: [
      "건전지 +극을 스위치에 연결하십시오.",
      "스위치의 반대쪽을 릴레이 코일에 연결하십시오.",
      "코일의 반대쪽을 전류계 +단자에 연결하십시오.",
      "전류계 -단자를 건전지 -극에 연결하십시오.",
    ],
    finish: "PB1을 누른 뒤 스위치를 열고 닫으며 코일 동작과 전류계 값이 바뀌는지 확인하십시오.",
    volts: [3, 6],
    v: 6,
  }),
  defineMission({
    id: "b19",
    no: 18,
    level: "상급",
    min: 25,
    title: "버튼으로 서보 위치 바꾸기",
    sub: "전원, 접지, 신호 단자를 구분합니다",
    principle: "서보 모터는 전원(VCC)과 접지(GND) 외에 신호(SIG) 선이 필요합니다. 이 회로에서는 버튼 입력을 신호로 보고 0°와 90° 위치가 바뀌는지 확인합니다.",
    specs: [spec.servo(), spec.pb()],
    edges: [["BAT+", "SV1_V"], ["BAT-", "SV1_G"], ["BAT+", "PB1_L"], ["PB1_R", "SV1_SIG"]],
    place: { SV1: [680, 320, 0], PB1: [440, 460, 0] },
    steps: [
      "건전지 +극을 서보 VCC(+)단자에 연결하십시오.",
      "건전지 -극을 서보 GND(-)단자에 연결하십시오.",
      "건전지 +극에서 택트 스위치로 신호를 가져오십시오.",
      "택트 스위치의 반대쪽을 서보 신호(SIG)단자에 연결하십시오.",
    ],
    finish: "PB1을 누른 뒤 택트 스위치를 눌러 서보 위치가 0°에서 90°로 바뀌는지 확인하십시오.",
    volts: [6],
  }),
];

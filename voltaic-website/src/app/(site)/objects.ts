import { asset } from "@/lib/asset";
import type { FCircuit, FPart, FResult } from "../design/freeCircuit";

/**
 * 만들고 싶은 사물. 초보자는 부품 이름보다 사물을 먼저 안다.
 * 사물을 고르면 그 안의 회로가 작업판에 올라오고, 실물 제작 전 점검·장바구니까지 이어진다.
 */
export type ObjectDef = {
  id: string;
  name: string;
  line: string;
  inside: string[]; // 안에 든 부품 (쉬운 이름)
  circuit: FCircuit;
  /** 지금 회로 상태에서 사물이 동작하는지 */
  active(r: FResult): boolean;
  /** 실물 만들기 전 마지막 확인 (사물마다 다른 것) */
  final: { part: string; img: string; check: string }[];
  /** 분해도와 5단계 열기에 쓰는 겉껍데기 모델 */
  shell: string;
  /** 전기 회로와 상관없이 원래 자리에 이미 들어 있는 부품 */
  fixed: FixedPart[];
  /** 분해도에서 겉껍데기 조각이 떨어질 방향 (노드 이름 앞부분, 가장 긴 변 = 1). 모델에 extras.explode가 있으면 그쪽을 쓴다 */
  explode?: [string, [number, number, number]][];
  /** 조각으로 나눌 수 없는 모델을 반으로 가르는 법: 눕히는 회전, 남길 높이 범위(전체 높이 비율), 가르는 높이 */
  halve?: { turn: [number, number, number]; keep: [number, number]; cut: number };
};

/** 회로 밖 부품의 모양. 3D에서는 단순한 형태로 그린다 */
export type FixedShape = "board" | "gear" | "reflector" | "blade" | "speaker" | "heatsink" | "spring" | "latch" | "frame";
export type FixedPart = { name: string; shape: FixedShape; note: string };

const W = (id: string, a: [string, "a" | "b"], b: [string, "a" | "b"]) => ({ id, a: { p: a[0], t: a[1] }, b: { p: b[0], t: b[1] }, routed: true });
const lit = (r: FResult, type: string, c: FCircuit) => c.parts.some((p) => p.type === type && (r.brightness[p.id] ?? 0) > 0.25);

const flashlight: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 160, y: 280, rot: 270 },
    { id: "SW1", type: "switch", x: 360, y: 160, rot: 0, on: false },
    { id: "R1", type: "resistor", x: 560, y: 160, rot: 0, ohms: 470 },
    { id: "LED1", type: "led", x: 720, y: 280, rot: 90 },
  ],
  wires: [W("w1", ["BT1", "b"], ["SW1", "a"]), W("w2", ["SW1", "b"], ["R1", "a"]), W("w3", ["R1", "b"], ["LED1", "a"]), W("w4", ["LED1", "b"], ["BT1", "a"])],
};

const telegraph: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 160, y: 300, rot: 270, volts: 9 },
    { id: "PB1", type: "push", x: 360, y: 140, rot: 0, on: false },
    { id: "BZ1", type: "buzzer", x: 560, y: 300, rot: 90 },
    { id: "R1", type: "resistor", x: 700, y: 140, rot: 0, ohms: 470 },
    { id: "LED1", type: "led", x: 820, y: 300, rot: 90 },
  ],
  wires: [
    W("w1", ["BT1", "b"], ["PB1", "a"]),
    W("w2", ["PB1", "b"], ["BZ1", "a"]),
    W("w3", ["PB1", "b"], ["R1", "a"]),
    W("w4", ["R1", "b"], ["LED1", "a"]),
    W("w5", ["BZ1", "b"], ["BT1", "a"]),
    W("w6", ["LED1", "b"], ["BT1", "a"]),
  ],
};

const pullLamp: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 200, y: 280, rot: 270, volts: 3 },
    { id: "SW1", type: "switch", x: 440, y: 160, rot: 0, on: false },
    { id: "LP1", type: "lamp", x: 680, y: 280, rot: 90 },
  ],
  wires: [W("w1", ["BT1", "b"], ["SW1", "a"]), W("w2", ["SW1", "b"], ["LP1", "a"]), W("w3", ["LP1", "b"], ["BT1", "a"])],
};

const doorlock: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 140, y: 300, rot: 270 },
    { id: "PB1", type: "push", x: 320, y: 140, rot: 0, on: false },
    { id: "M1", type: "motor", x: 560, y: 300, rot: 90 },
    { id: "R1", type: "resistor", x: 700, y: 140, rot: 0, ohms: 470 },
    { id: "LED1", type: "led", x: 820, y: 300, rot: 90 },
  ],
  wires: [
    W("w1", ["BT1", "b"], ["PB1", "a"]),
    W("w2", ["PB1", "b"], ["M1", "a"]),
    W("w3", ["PB1", "b"], ["R1", "a"]),
    W("w4", ["R1", "b"], ["LED1", "a"]),
    W("w5", ["M1", "b"], ["BT1", "a"]),
    W("w6", ["LED1", "b"], ["BT1", "a"]),
  ],
};

const fan: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 160, y: 280, rot: 270, volts: 9 },
    { id: "F1", type: "fuse", x: 340, y: 160, rot: 0 },
    { id: "SW1", type: "switch", x: 540, y: 160, rot: 0, on: false },
    { id: "M1", type: "motor", x: 720, y: 280, rot: 90 },
  ],
  wires: [W("w1", ["BT1", "b"], ["F1", "a"]), W("w2", ["F1", "b"], ["SW1", "a"]), W("w3", ["SW1", "b"], ["M1", "a"]), W("w4", ["M1", "b"], ["BT1", "a"])],
};

const deskLamp: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 140, y: 300, rot: 270 },
    { id: "SW1", type: "switch", x: 320, y: 140, rot: 0, on: false },
    { id: "R1", type: "resistor", x: 540, y: 140, rot: 0, ohms: 470 },
    { id: "LED1", type: "led", x: 700, y: 300, rot: 90 },
    { id: "R2", type: "resistor", x: 540, y: 460, rot: 0, ohms: 470 },
    { id: "LED2", type: "led", x: 820, y: 300, rot: 90 },
  ],
  wires: [
    W("w1", ["BT1", "b"], ["SW1", "a"]),
    W("w2", ["SW1", "b"], ["R1", "a"]),
    W("w3", ["R1", "b"], ["LED1", "a"]),
    W("w4", ["SW1", "b"], ["R2", "a"]),
    W("w5", ["R2", "b"], ["LED2", "a"]),
    W("w6", ["LED1", "b"], ["BT1", "a"]),
    W("w7", ["LED2", "b"], ["BT1", "a"]),
  ],
};

const doorbell: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 200, y: 280, rot: 270 },
    { id: "PB1", type: "push", x: 440, y: 160, rot: 0, on: false },
    { id: "BZ1", type: "buzzer", x: 680, y: 280, rot: 90 },
  ],
  wires: [W("w1", ["BT1", "b"], ["PB1", "a"]), W("w2", ["PB1", "b"], ["BZ1", "a"]), W("w3", ["BZ1", "b"], ["BT1", "a"])],
};

const handFan: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 200, y: 280, rot: 270, volts: 6 },
    { id: "SW1", type: "switch", x: 440, y: 160, rot: 0, on: false },
    { id: "M1", type: "motor", x: 680, y: 280, rot: 90 },
  ],
  wires: [W("w1", ["BT1", "b"], ["SW1", "a"]), W("w2", ["SW1", "b"], ["M1", "a"]), W("w3", ["M1", "b"], ["BT1", "a"])],
};

const robotVac: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 140, y: 300, rot: 270, volts: 6 },
    { id: "SW1", type: "switch", x: 340, y: 140, rot: 0, on: false },
    { id: "M1", type: "motor", x: 560, y: 300, rot: 90 },
    { id: "R1", type: "resistor", x: 700, y: 140, rot: 0, ohms: 220 },
    { id: "LED1", type: "led", x: 820, y: 300, rot: 90 },
  ],
  wires: [
    W("w1", ["BT1", "b"], ["SW1", "a"]),
    W("w2", ["SW1", "b"], ["M1", "a"]),
    W("w3", ["SW1", "b"], ["R1", "a"]),
    W("w4", ["R1", "b"], ["LED1", "a"]),
    W("w5", ["M1", "b"], ["BT1", "a"]),
    W("w6", ["LED1", "b"], ["BT1", "a"]),
  ],
};

export const OBJECTS: ObjectDef[] = [
  {
    id: "flashlight",
    name: "손전등",
    line: "스위치를 밀면 LED가 켜집니다.",
    inside: ["건전지 9V", "밀기 스위치", "저항 470Ω", "LED"],
    circuit: flashlight,
    active: (r) => lit(r, "led", flashlight),
    shell: asset("/models_everyday/flashlight.glb"),
    fixed: [{ name: "반사판", shape: "reflector", note: "LED 빛을 앞으로 모읍니다" }, { name: "건전지 받침 리브", shape: "frame", note: "아래 제품 케이스 안에서 건전지가 흔들리지 않게 잡습니다" }],
    final: [
      { part: "건전지", img: "battery_9v", check: "스냅 단자 빨강 선이 + 쪽" },
      { part: "LED", img: "led", check: "긴 다리가 저항 쪽" },
      { part: "저항", img: "resistor", check: "노랑, 보라, 갈색 띠(470Ω)" },
      { part: "스위치", img: "slideSwitch", check: "가운데 다리를 회로에 연결" },
    ],
  },
  {
    id: "doorlock",
    name: "디지털 도어락",
    line: "열림 버튼을 누르면 모터가 걸쇠를 당기고 초록 불이 켜집니다.",
    inside: ["건전지 9V", "누름 버튼", "모터", "저항 470Ω", "LED"],
    circuit: doorlock,
    active: (r) => lit(r, "motor", doorlock),
    shell: asset("/models/samsungDoorLock.glb"),
    // 모델은 문 바깥 번호판 몸체와 안쪽 몸체 두 개다. 번호판이 위로 오게 눕히고, 바깥 몸체만 두께 가운데를 갈라 연다
    halve: { turn: [-Math.PI / 2, 0, 0], keep: [0.6, 1], cut: 0.69 },
    fixed: [{ name: "제어 보드(CPU)", shape: "board", note: "번호를 확인합니다. 이번 회로와 따로 동작합니다" }, { name: "걸쇠 기어", shape: "gear", note: "모터 힘을 걸쇠로 전합니다" }, { name: "걸쇠", shape: "latch", note: "문틀에 걸리는 쇠막대" }],
    final: [
      { part: "건전지", img: "battery_9v", check: "스냅 단자 빨강 선이 + 쪽" },
      { part: "누름 버튼", img: "pushButton_tactile", check: "대각선 두 다리를 사용" },
      { part: "모터", img: "dcMotor", check: "축이 걸쇠에 닿지 않게 고정" },
      { part: "LED", img: "led", check: "긴 다리가 저항 쪽" },
    ],
  },
  {
    id: "pulllamp",
    name: "당김줄 전등",
    line: "줄을 당기면 스위치가 닫혀 전구가 켜집니다. 3V 전구에는 3V 건전지를 씁니다.",
    inside: ["건전지 3V", "당김줄 스위치", "꼬마전구 3V"],
    circuit: pullLamp,
    active: (r) => lit(r, "lamp", pullLamp),
    shell: asset("/models/objects/pull_chain_light_socket/pull_chain_light_socket.gltf"),
    fixed: [{ name: "당김줄 레버", shape: "spring", note: "줄을 당기면 스위치를 밀어 줍니다" }, { name: "전구 소켓 틀", shape: "frame", note: "전구를 돌려 끼우는 틀" }],
    final: [
      { part: "건전지", img: "battery_3v", check: "전구와 같은 3V" },
      { part: "꼬마전구", img: "lamp", check: "소켓에 끝까지 돌려 끼움" },
      { part: "스위치", img: "slideSwitch", check: "줄을 당기면 닫히는지 확인" },
    ],
  },
  {
    id: "fan",
    name: "실링팬",
    line: "스위치를 켜면 모터가 날개를 돌립니다. 퓨즈가 모터를 지킵니다.",
    inside: ["건전지 9V", "퓨즈 1A", "밀기 스위치", "DC 모터"],
    circuit: fan,
    active: (r) => lit(r, "motor", fan),
    shell: asset("/models/objects/ceiling_fan/ceiling_fan.gltf"),
    fixed: [{ name: "날개", shape: "blade", note: "모터 축에 끼워 돕니다" }, { name: "모터 받침", shape: "frame", note: "모터를 몸통에 고정합니다" }],
    final: [
      { part: "건전지", img: "battery_9v", check: "스냅 단자 빨강 선이 + 쪽" },
      { part: "퓨즈", img: "fuse", check: "건전지 바로 다음에 연결" },
      { part: "모터", img: "dcMotor", check: "날개가 손에 닿지 않게 덮개" },
    ],
  },
  {
    id: "telegraph",
    name: "모스 전신기",
    line: "전건(누름 버튼)을 누르는 동안 부저가 울리고 불이 켜집니다.",
    inside: ["건전지 9V", "누름 버튼", "부저", "저항 470Ω", "LED"],
    circuit: telegraph,
    active: (r) => lit(r, "buzzer", telegraph),
    shell: asset("/models_everyday/telegraph.glb"),
    fixed: [
      { name: "전건 스프링", shape: "spring", note: "누른 전건을 다시 올립니다" },
      { name: "전건 접점", shape: "latch", note: "전건을 누르면 아래 누름 버튼을 함께 누릅니다" },
      { name: "스피커 그릴", shape: "speaker", note: "부저 소리가 덮개 밖으로 나오는 구멍입니다" },
    ],
    final: [
      { part: "건전지", img: "battery_9v", check: "스냅 단자 빨강 선이 + 쪽" },
      { part: "부저", img: "buzzer", check: "+ 표시 다리가 버튼 쪽" },
      { part: "LED", img: "led", check: "긴 다리가 저항 쪽" },
    ],
  },
  {
    id: "desklamp",
    name: "책상 스탠드",
    line: "스위치를 켜면 LED 두 개가 나란히 켜져 책상을 넓게 비춥니다.",
    inside: ["건전지 9V", "밀기 스위치", "저항 470Ω 2개", "LED 2개"],
    circuit: deskLamp,
    active: (r) => lit(r, "led", deskLamp),
    shell: asset("/models_everyday/deskLamp.glb"),
    fixed: [
      { name: "LED 방열판", shape: "heatsink", note: "LED 열을 식힙니다" },
      { name: "갓 받침 틀", shape: "frame", note: "갓과 기둥을 잇습니다" },
    ],
    final: [
      { part: "건전지", img: "battery_9v", check: "스냅 단자 빨강 선이 + 쪽" },
      { part: "LED", img: "led", check: "LED마다 저항을 하나씩" },
      { part: "저항", img: "resistor", check: "노랑, 보라, 갈색 띠(470Ω) 2개" },
      { part: "스위치", img: "slideSwitch", check: "두 갈래로 나뉘기 전에 연결" },
    ],
  },
  {
    id: "doorbell",
    name: "초인종",
    line: "버튼을 누르는 동안 부저가 울립니다.",
    inside: ["건전지 9V", "누름 버튼", "부저"],
    circuit: doorbell,
    active: (r) => lit(r, "buzzer", doorbell),
    shell: asset("/models_everyday/doorbell.glb"),
    fixed: [
      { name: "무선 모듈 보드", shape: "board", note: "알림 신호를 전달하는 별도 모듈입니다. 현재 구성하는 주회로와는 독립적으로 동작합니다." },
      { name: "버튼 스프링", shape: "spring", note: "누른 버튼을 다시 올립니다" },
    ],
    final: [
      { part: "건전지", img: "battery_9v", check: "스냅 단자 빨강 선이 + 쪽" },
      { part: "누름 버튼", img: "pushButton_tactile", check: "대각선 두 다리를 사용" },
      { part: "부저", img: "buzzer", check: "+ 표시 다리가 버튼 쪽" },
    ],
  },
  {
    id: "handfan",
    name: "손풍기",
    line: "스위치를 켜면 모터가 바람개비를 돌려 바람을 냅니다. 6V 건전지 묶음을 씁니다.",
    inside: ["건전지 6V", "밀기 스위치", "DC 모터"],
    circuit: handFan,
    active: (r) => lit(r, "motor", handFan),
    shell: asset("/models_everyday/handFan.glb"),
    explode: [
      ["GuardRingFront", [0, 0.06, 0.62]],
      ["GuardMidFront", [0, 0.06, 0.62]],
      ["GuardHubFront", [0, 0.06, 0.62]],
      ["GuardSpokesFront", [0, 0.06, 0.62]],
      ["Blades", [0, 0.06, 0.36]],
      ["GuardRingRear", [0, 0.06, -0.5]],
      ["GuardMidRear", [0, 0.06, -0.5]],
      ["GuardHubRear", [0, 0.06, -0.5]],
      ["GuardSpokesRear", [0, 0.06, -0.5]],
      ["MotorHub", [0, 0.06, -0.26]],
      ["MotorDrum", [0, 0.06, -0.26]],
      ["Switch", [0.42, 0, 0.1]],
      ["BatteryCap", [0, -0.3, 0]],
    ],
    fixed: [
      { name: "바람개비", shape: "blade", note: "모터 축에 끼워 바람을 만듭니다" },
      { name: "건전지 홀더 틀", shape: "frame", note: "손잡이 안에서 건전지를 잡습니다" },
    ],
    final: [
      { part: "건전지", img: "battery_6v", check: "홀더의 + 표시 방향대로" },
      { part: "모터", img: "dcMotor", check: "바람개비가 몸통에 닿지 않게" },
      { part: "스위치", img: "slideSwitch", check: "가운데 다리를 회로에 연결" },
    ],
  },
  {
    id: "robotvac",
    name: "로봇청소기",
    line: "스위치를 켜면 모터가 브러시를 돌리고 동작 표시등이 켜집니다.",
    inside: ["건전지 6V", "밀기 스위치", "DC 모터", "저항 220Ω", "LED"],
    circuit: robotVac,
    active: (r) => lit(r, "motor", robotVac),
    shell: asset("/models_everyday/robotVacuum.glb"),
    fixed: [
      { name: "구동 바퀴", shape: "gear", note: "양쪽 바퀴가 본체를 움직입니다. 별도 구동부로 동작합니다." },
      { name: "사이드 브러시", shape: "blade", note: "모서리 먼지를 안쪽으로 쓸어 모읍니다" },
      { name: "먼지통", shape: "frame", note: "빨아들인 먼지를 모아 둡니다" },
    ],
    final: [
      { part: "건전지", img: "battery_6v", check: "홀더의 + 표시 방향대로" },
      { part: "모터", img: "dcMotor", check: "브러시 기어와 맞물리게 고정" },
      { part: "저항", img: "resistor", check: "빨강, 빨강, 갈색 띠(220Ω)" },
      { part: "LED", img: "led", check: "긴 다리가 저항 쪽" },
    ],
  },
];

/** 겉껍데기(Shell)와 안쪽 회로(Inside)가 나뉜 모델: 완성품 보기에서 투시를 켤 수 있다 */
export const XRAY_IDS = new Set(["flashlight", "telegraph", "doorbell", "desklamp", "robotvac"]);

export const objectOf = (id: string | null) => OBJECTS.find((o) => o.id === id) ?? OBJECTS[0];

export const ELEC_NAME: Record<string, string> = {
  battery: "건전지",
  switch: "밀기 스위치",
  push: "누름 버튼",
  resistor: "저항",
  led: "LED",
  lamp: "꼬마전구",
  buzzer: "부저",
  motor: "DC 모터",
  fuse: "퓨즈",
  diode: "다이오드",
};

export const elecLabel = (p: FPart) =>
  p.type === "battery" ? `건전지 ${p.volts ?? 9}V` : p.type === "resistor" ? `저항 ${p.ohms ?? 470}Ω` : (ELEC_NAME[p.type] ?? p.type);

/** 분해도와 열기 화면에 나오는 부품 하나 */
export type Item = { key: string; no: number; kind: "elec" | "fixed"; name: string; note: string; part?: FPart; fixed?: FixedPart };

export function itemsOf(obj: ObjectDef): Item[] {
  const elec: Item[] = obj.circuit.parts.map((p) => ({ key: p.id, no: 0, kind: "elec", name: `${p.id} ${elecLabel(p)}`, note: "직접 연결해 넣는 전기 부품", part: p }));
  const fixed: Item[] = obj.fixed.map((f, i) => ({ key: `fx${i}`, no: 0, kind: "fixed", name: f.name, note: f.note, fixed: f }));
  return [...elec, ...fixed].map((it, i) => ({ ...it, no: i + 1 }));
}


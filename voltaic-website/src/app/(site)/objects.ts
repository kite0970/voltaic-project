import type { FCircuit, FResult } from "../design/freeCircuit";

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
};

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

export const OBJECTS: ObjectDef[] = [
  {
    id: "flashlight",
    name: "손전등",
    line: "스위치를 밀면 LED가 켜집니다.",
    inside: ["건전지 9V", "밀기 스위치", "저항 470Ω", "LED"],
    circuit: flashlight,
    active: (r) => lit(r, "led", flashlight),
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
    final: [
      { part: "건전지", img: "battery_3v", check: "전구와 같은 3V" },
      { part: "꼬마전구", img: "lamp", check: "소켓에 끝까지 돌려 끼움" },
      { part: "스위치", img: "slideSwitch", check: "줄을 당기면 닫히는지 확인" },
    ],
  },
  {
    id: "fan",
    name: "선풍기",
    line: "스위치를 켜면 모터가 날개를 돌립니다. 퓨즈가 모터를 지킵니다.",
    inside: ["건전지 9V", "퓨즈 1A", "밀기 스위치", "DC 모터"],
    circuit: fan,
    active: (r) => lit(r, "motor", fan),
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
    final: [
      { part: "건전지", img: "battery_9v", check: "스냅 단자 빨강 선이 + 쪽" },
      { part: "부저", img: "buzzer", check: "+ 표시 다리가 버튼 쪽" },
      { part: "LED", img: "led", check: "긴 다리가 저항 쪽" },
    ],
  },
];

export const objectOf = (id: string | null) => OBJECTS.find((o) => o.id === id) ?? OBJECTS[0];

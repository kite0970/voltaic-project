import type { DKind } from "./learn/diagrams";

/** 부품 사진 id → 전기 기호. 부품·회로도 배우기·퀴즈가 같이 쓴다 */
export const SYMBOL_OF: Record<string, { kind: DKind; code: string }> = {
  battery_9v: { kind: "battery", code: "BT" },
  battery_3v: { kind: "battery", code: "BT" },
  slideSwitch: { kind: "switch", code: "SW" },
  toggleSwitch: { kind: "toggle", code: "SW" },
  pushButton_tactile: { kind: "push", code: "PB" },
  pushButton_22mm: { kind: "push", code: "PB" },
  led: { kind: "led", code: "LED" },
  lamp: { kind: "lamp", code: "L" },
  pilotLamp: { kind: "lamp", code: "PL" },
  buzzer: { kind: "buzzer", code: "BZ" },
  dcMotor: { kind: "motor", code: "M" },
  resistor: { kind: "resistor", code: "R" },
  potentiometer: { kind: "pot", code: "VR" },
  fuse: { kind: "fuse", code: "F" },
  diode: { kind: "diode", code: "D" },
  voltmeter: { kind: "voltmeter", code: "V" },
  ammeter: { kind: "ammeter", code: "A" },
};

/** 전기 기호 읽는 법 표 순서 */
export const GUIDE: { img: string; kind: DKind; code: string }[] = [
  { img: "battery_9v", kind: "battery", code: "BT" },
  { img: "slideSwitch", kind: "switch", code: "SW" },
  { img: "toggleSwitch", kind: "toggle", code: "SW" },
  { img: "pushButton_tactile", kind: "push", code: "PB" },
  { img: "resistor", kind: "resistor", code: "R" },
  { img: "potentiometer", kind: "pot", code: "VR" },
  { img: "fuse", kind: "fuse", code: "F" },
  { img: "diode", kind: "diode", code: "D" },
  { img: "led", kind: "led", code: "LED" },
  { img: "lamp", kind: "lamp", code: "L" },
  { img: "buzzer", kind: "buzzer", code: "BZ" },
  { img: "dcMotor", kind: "motor", code: "M" },
  { img: "voltmeter", kind: "voltmeter", code: "V" },
  { img: "ammeter", kind: "ammeter", code: "A" },
];

/**
 * 공개문제 01번 제어회로 동작 (voltaic_exam_circuit_pack의 시험판 논리를 회로도 줄 단위로 옮김).
 * 줄(rung)마다 접점이 붙었는지 계산해, 전류가 흐르는 줄만 회로도에 번개로 보여 준다.
 */

export type SeqInput = { mccb: boolean; trip: boolean; mode: "A" | "M"; waterLow: boolean; pb1: boolean; pb0: boolean };
export type SeqState = SeqInput & { hold: boolean; tDone: boolean; flick: boolean };

export type SeqOut = {
  ctrl: boolean; // EOCR 10-4를 지나 제어 전원이 들어옴
  tripBus: boolean; // EOCR 10-5를 지나 경보 쪽에 전원
  fr: boolean;
  yl: boolean;
  bz: boolean;
  x: boolean; // 릴레이 X (자동: FLS 4-3)
  tcoil: boolean; // 타이머 T 코일 (수동 기동 + 자기유지)
  mc1: boolean;
  mc2: boolean;
  rl: boolean;
  gl: boolean;
  mc1Auto: boolean;
};

export const SEQ_START: SeqState = { mccb: false, trip: false, mode: "M", waterLow: true, pb1: false, pb0: false, hold: false, tDone: false, flick: false };

export function evaluate(s: SeqState): SeqOut {
  const power = s.mccb;
  const ctrl = power && !s.trip;
  const tripBus = power && s.trip;
  const x = ctrl && s.mode === "A" && s.waterLow;
  const m0 = ctrl && s.mode === "M" && !s.pb0;
  const tcoil = m0 && !x && (s.pb1 || s.hold);
  const mc1Auto = ctrl && x;
  const mc1 = tcoil || mc1Auto;
  const mc2 = tcoil && s.tDone;
  return { ctrl, tripBus, fr: tripBus, yl: tripBus && !s.flick, bz: tripBus && s.flick, x, tcoil, mc1, mc2, rl: mc1, gl: mc2, mc1Auto };
}

/** 입력이 바뀐 뒤 자기유지(T 1-3)까지 반영한 다음 상태 */
export function settle(s: SeqState): SeqState {
  const out = evaluate(s);
  return { ...s, hold: out.tcoil, tDone: out.tcoil ? s.tDone : false };
}

/** 동작 확인 항목: 실제로 그렇게 움직인 걸 보면 체크 */
export const CHECKS: { id: string; title: string; how: string; rungs: string[] }[] = [
  { id: "ctrl", title: "제어 전원이 EOCR 10-4를 지나 들어옵니다", how: "MCCB를 올려 보십시오", rungs: ["r4", "r5"] },
  { id: "start", title: "PB1을 누르면 MC1이 붙고 RL이 켜집니다", how: "수동(M)에서 PB1", rungs: ["r5", "r6", "r8"] },
  { id: "hold", title: "PB1을 떼도 T 1-3으로 계속 붙어 있습니다", how: "PB1을 눌렀다 떼기", rungs: ["r5"] },
  { id: "seq", title: "3초 뒤 T 8-6이 닫혀 MC2가 붙고 GL이 켜집니다", how: "기다리기", rungs: ["r7", "r9"] },
  { id: "stop", title: "PB0을 누르면 모두 멈춥니다", how: "운전 중에 PB0", rungs: ["r5"] },
  { id: "auto", title: "자동(A)에서 물이 낮으면 X가 붙어 MC1이 돕니다", how: "셀렉터 A, 수위 낮음", rungs: ["r4", "r6", "r8"] },
  { id: "trip", title: "EOCR 트립이면 제어가 끊기고 YL, BZ가 번갈아 켜집니다", how: "EOCR 트립", rungs: ["r1", "r2", "r3"] },
];

export function observed(prev: SeqState, next: SeqState, done: Set<string>): Set<string> {
  const a = evaluate(prev);
  const b = evaluate(next);
  const out = new Set(done);
  if (b.ctrl) out.add("ctrl");
  if (b.mc1 && next.mode === "M" && b.tcoil) out.add("start");
  if (b.tcoil && !next.pb1) out.add("hold");
  if (b.mc2) out.add("seq");
  if (a.mc1 && next.pb0 && !b.mc1) out.add("stop");
  if (b.mc1Auto) out.add("auto");
  if (b.tripBus) out.add("trip");
  return out;
}

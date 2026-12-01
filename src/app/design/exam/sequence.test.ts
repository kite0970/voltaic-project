import { describe, expect, it } from "vitest";
import { SEQ_START, evaluate, settle } from "./sequence";

describe("01번 제어회로 동작", () => {
  const on = settle({ ...SEQ_START, mccb: true });
  it("MCCB만 올리면 대기", () => expect(evaluate(on).mc1).toBe(false));
  it("PB1 → MC1, 떼도 자기유지", () => {
    const pressed = settle({ ...on, pb1: true });
    expect(evaluate(pressed).mc1).toBe(true);
    const released = settle({ ...pressed, pb1: false });
    expect(evaluate(released).mc1).toBe(true);
    expect(evaluate({ ...released, tDone: true }).mc2).toBe(true);
  });
  it("PB0 → 정지, 자기유지 풀림", () => {
    const run = settle({ ...settle({ ...on, pb1: true }), pb1: false });
    const stop = settle({ ...run, pb0: true });
    expect(evaluate(stop).mc1).toBe(false);
    expect(evaluate(settle({ ...stop, pb0: false })).mc1).toBe(false);
  });
  it("자동에서 물이 낮으면 X → MC1, 가득이면 멈춤", () => {
    expect(evaluate(settle({ ...on, mode: "A" })).mc1).toBe(true);
    expect(evaluate(settle({ ...on, mode: "A", waterLow: false })).mc1).toBe(false);
  });
  it("트립이면 제어가 끊기고 경보", () => {
    const t = evaluate(settle({ ...settle({ ...on, pb1: true }), trip: true }));
    expect(t.mc1).toBe(false);
    expect(t.yl || t.bz).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { SAMPLE, cleanLayout, runFree, unconnected, wirePaths } from "./freeCircuit";

describe("자유 회로도", () => {
  it("샘플 손전등은 작업판과 같은 14.8mA로 켜진다", () => {
    const { result, issues } = runFree(SAMPLE, true);
    expect(result.partI.L1 * 1000).toBeCloseTo(14.8, 0);
    expect(issues[0].code).toBe("ok");
  });
  it("전원이 꺼져 있으면 정지 안내", () => {
    expect(runFree(SAMPLE, false).issues[0].code).toBe("stopped");
  });
  it("+ 와 − 를 바로 이으면 합선, 그 전선이 오류 전선", () => {
    const c = { ...SAMPLE, wires: [...SAMPLE.wires, { id: "x", a: { p: "B1", t: "b" as const }, b: { p: "B1", t: "a" as const }, routed: true }] };
    const { issues } = runFree(c, true);
    expect(issues[0].code).toBe("short");
    expect(issues[0].ids).toContain("x");
  });
  it("저항을 빼고 바로 이으면 LED가 탄다", () => {
    const c = {
      parts: SAMPLE.parts.filter((p) => p.id !== "R1"),
      wires: [SAMPLE.wires[0], { id: "j", a: { p: "S1", t: "b" as const }, b: { p: "L1", t: "a" as const }, routed: true }, SAMPLE.wires[3]],
    };
    const { circuit, issues } = runFree(c, true);
    expect(circuit.parts.find((p) => p.id === "L1")!.burned).toBe(true);
    expect(issues[0].code).toBe("burned");
  });
  it("LED를 거꾸로 돌리면 거꾸로 위험", () => {
    const c = { ...SAMPLE, parts: SAMPLE.parts.map((p) => (p.id === "L1" ? { ...p, rot: 270 } : p)) };
    // 돌려도 단자 이름(a=+)은 그대로라, 전선을 바꿔 이어 거꾸로를 만든다
    const rev = { ...c, wires: c.wires.map((w) => (w.id === "w3" ? { ...w, b: { p: "L1", t: "b" as const } } : w.id === "w4" ? { ...w, a: { p: "L1", t: "a" as const } } : w)) };
    expect(runFree(rev, true).issues.map((i) => i.code)).toContain("led-reverse-high");
  });
  it("빈 단자는 미연결로 센다", () => {
    const c = { ...SAMPLE, wires: SAMPLE.wires.slice(0, 3) };
    expect(unconnected(c)).toHaveLength(2);
    expect(runFree(c, true).issues[0].code).toBe("unconnected");
  });
  it("정리하면 부품이 40px 격자에 맞고 전선이 직각이 된다", () => {
    const messy = { parts: SAMPLE.parts.map((p) => ({ ...p, x: p.x + 13, y: p.y - 7 })), wires: SAMPLE.wires.map((w) => ({ ...w, routed: false })) };
    const clean = cleanLayout(messy);
    expect(clean.parts.every((p) => p.x % 40 === 0 && p.y % 40 === 0)).toBe(true);
    expect(clean.wires.every((w) => w.routed)).toBe(true);
    expect(Object.keys(wirePaths(clean))).toHaveLength(4);
  });
});

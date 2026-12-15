import { describe, expect, it } from "vitest";
import { runFree, unconnected, type FCircuit } from "../../design/freeCircuit";
import { MISSIONS } from "./missions";

/** 스위치와 버튼을 모두 닫은 완성 회로 */
const closed = (c: FCircuit): FCircuit => ({ ...c, parts: c.parts.map((p) => (p.type === "switch" || p.type === "push" ? { ...p, on: true } : p)) });

describe("02 예제 회로 18개", () => {
  it("18개이고 번호가 01부터 18까지 차례대로입니다", () => {
    expect(MISSIONS.map((m) => m.no)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
  });

  for (const m of MISSIONS) {
    it(`${String(m.no).padStart(2, "0")} ${m.title}: 안내대로 모두 이으면 위험 없이 동작합니다`, () => {
      expect(m.steps.length).toBe(m.circuit.wires.length);
      expect(unconnected(m.circuit)).toEqual([]);
      const { issues, result, circuit } = runFree(closed(m.circuit), true);
      expect(circuit.parts.filter((p) => p.burned).map((p) => p.id)).toEqual([]);
      expect(issues.filter((i) => i.level === "danger" || i.level === "warn").map((i) => i.code)).toEqual([]);
      expect(Math.abs(result.batteryI)).toBeGreaterThan(1e-4);
      expect(issues[0].code).toBe("ok");
    });
  }

  it("전선을 하나도 잇지 않으면 전류가 흐르지 않습니다", () => {
    for (const m of MISSIONS) expect(Math.abs(runFree({ ...closed(m.circuit), wires: [] }, true).result.batteryI)).toBeLessThan(1e-6);
  });

  it("서보는 신호 버튼을 눌러야 90°로 돕니다", () => {
    const m = MISSIONS.find((x) => x.id === "b19")!;
    const up = runFree(m.circuit, true).result.brightness.SV1;
    const down = runFree(closed(m.circuit), true).result.brightness.SV1;
    expect(up).toBe(0.5);
    expect(down).toBe(1);
  });

  it("빛 센서가 어두우면 전류가 줄어듭니다", () => {
    const m = MISSIONS.find((x) => x.id === "b10")!;
    const at = (light: number) => Math.abs(runFree({ ...m.circuit, parts: m.circuit.parts.map((p) => (p.type === "cds" ? { ...p, light } : p)) }, true).result.batteryI);
    expect(at(0)).toBeLessThan(at(1) / 5);
  });

  it("콘덴서가 충전되면 전류가 줄어듭니다", () => {
    const m = MISSIONS.find((x) => x.id === "b13")!;
    const at = (vc: number) => Math.abs(runFree(closed({ ...m.circuit, parts: m.circuit.parts.map((p) => (p.type === "capacitor" ? { ...p, vc } : p)) }), true).result.batteryI);
    expect(at(3)).toBeLessThan(at(0));
    expect(at(4.2)).toBeLessThan(1e-4);
  });
});

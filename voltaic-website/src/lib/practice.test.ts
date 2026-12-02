import { describe, expect, it } from "vitest";
import { simulate } from "./circuit/simulate";
import { canPlace } from "./editor/geometry";
import { routeWires } from "./editor/wiring";
import { buildBatch, buildById, sampleBuilds } from "./practice";

describe("직접 만들기 연습", () => {
  const samples = sampleBuilds(8);

  it("정답 회로는 깔끔하게 놓이고, 판정을 통과한다", () => {
    for (const b of samples) {
      const d = b.solution();
      for (const c of d.components) expect(canPlace(d.components, c, c.id), `${b.id} ${c.id}`).toBe(true);
      expect(routeWires(d).every((r) => !r.fallback), b.id).toBe(true);
      expect(b.check(d, simulate(d, { idealBattery: true })), b.id).toBe(true);
    }
  });

  it("빈 회로판이나 부품만 놓은 회로는 통과하지 못한다", () => {
    for (const b of samples) {
      const d = b.solution();
      const loose = { ...d, wires: [] };
      expect(b.check(loose, simulate(loose, { idealBattery: true })), b.id).toBe(false);
    }
  });

  it("묶음은 덜 푼 주제부터 새로 만든다", () => {
    const first = buildBatch("sprout", {}, 1, 5);
    expect(first).toHaveLength(5);
    const solved = Object.fromEntries(first.map((id) => [`sprout:build:${id}`, true]));
    const second = buildBatch("sprout", solved, 2, 5);
    expect(buildById(second[0])!.principle).not.toBe(buildById(first[0])!.principle);
    expect(new Set([...first, ...second]).size).toBe(10);
  });
});

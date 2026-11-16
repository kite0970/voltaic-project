import { describe, expect, it } from "vitest";
import { simulate } from "./circuit/simulate";
import { buildBom, ledResistorAdvice } from "./bom";
import { SEED_POSTS, decodeCircuit, encodeCircuit } from "./community";
import { canPlace } from "./editor/geometry";
import { routeWires } from "./editor/wiring";
import { follow } from "./follow";
import { DRAWINGS } from "./drawings";
import { LESSONS } from "./lessons";
import { PROJECTS } from "./projects";
import { MISSIONS } from "./missions";
import { emptyDoc } from "../store/editor";
import type { CircuitDoc } from "./circuit/types";

function placesAndRoutes(d: CircuitDoc) {
  for (const c of d.components) expect(canPlace(d.components, c, c.id), c.id).toBe(true);
  const routed = routeWires(d);
  expect(routed.every((r) => !r.fallback)).toBe(true);
}

describe("따라 만들기", () => {
  const target = LESSONS[0].target();

  it("부품 놓기 → 전선 잇기 순서로 안내한다", () => {
    let s = follow(target, emptyDoc(), null);
    expect(s.step?.kind).toBe("place");
    expect(s.palette).toEqual(["battery"]);

    const placed: CircuitDoc = { ...target, wires: [] };
    s = follow(target, placed, null);
    expect(s.terminals).toEqual(["BT1:+", "L1:1"]);
    expect(s.ghostWires).toEqual([["BT1:+", "L1:1"]]);

    s = follow(target, placed, { component: "BT1", terminal: "+" });
    expect(s.terminals).toEqual(["L1:1"]);

    expect(follow(target, target, null).complete).toBe(true);
  });

  it("반대 방향으로 이어도 연결된 것으로 본다", () => {
    const flipped = { ...target, wires: target.wires.map((w) => ({ ...w, from: w.to, to: w.from })) };
    expect(follow(target, flipped, null).complete).toBe(true);
  });
});

describe("수업", () => {
  for (const lesson of LESSONS) {
    it(`${lesson.title}: 완성 그림이 깔끔하게 놓이고 경고 없이 동작한다`, () => {
      const d = lesson.target();
      placesAndRoutes(d);
      expect(simulate(d, { idealBattery: true }).diagnostics.filter((x) => x.level !== "info")).toEqual([]);
      if (lesson.quiz) expect(lesson.quiz.options.filter((o) => o.correct)).toHaveLength(1);
    });
  }

  it("저항 수업의 숫자는 딱 떨어진다 (6V, 10Ω + 전구 10Ω → 0.3A, 전구·저항 각 0.9W)", () => {
    const d = LESSONS.find((l) => l.id === "microwave")!.target();
    const r = simulate(d, { idealBattery: true });
    expect(r.summary.current).toBeCloseTo(0.3, 4);
    expect(r.components.L1.power).toBeCloseTo(0.9, 4);
    expect(r.components.R1.power).toBeCloseTo(0.9, 4);
  });
});

describe("실무 과제", () => {
  for (const p of PROJECTS) {
    it(`${p.title}: 도면이 깔끔하고, 도면대로 만들면 통과한다`, () => {
      const d = p.drawing();
      placesAndRoutes(d);
      expect(p.check(d)).toBe(true);
    });
  }

  it("자기유지 접점을 빼면 통과하지 못한다", () => {
    const p = PROJECTS.find((x) => x.id === "self-hold")!;
    const d = p.drawing();
    expect(p.check({ ...d, wires: d.wires.filter((w) => !(w.from.component === "K1" && w.from.terminal === "NO")) })).toBe(false);
  });

  it("퓨즈를 0.5A로 고르면 통과하지 못한다", () => {
    const p = PROJECTS.find((x) => x.id === "fuse-select")!;
    const d = p.drawing();
    const wrong = { ...d, components: d.components.map((c) => (c.type === "fuse" ? { ...c, properties: { rating: 0.5 as const, blown: false } } : c)) };
    expect(p.check(wrong)).toBe(false);
  });
});

describe("도면 자료실", () => {
  for (const dr of DRAWINGS) {
    it(`${dr.no} ${dr.title}: 깔끔하게 놓이고 경고 없이 동작한다`, () => {
      const d = dr.doc();
      placesAndRoutes(d);
      expect(simulate(d).diagnostics.filter((x) => x.level !== "info")).toEqual([]);
    });
  }
});

describe("미션 모범 답안", () => {
  for (const m of MISSIONS) {
    it(`${m.title}: 답안이 미션을 통과한다`, () => {
      const d = m.solution();
      placesAndRoutes(d);
      expect(m.check(d, simulate(d))).toBe(true);
    });
  }
});

describe("회로 광장", () => {
  for (const p of SEED_POSTS) {
    it(`${p.title}: 깔끔하게 놓이고 경고 없이 동작한다`, () => {
      placesAndRoutes(p.doc);
      expect(simulate(p.doc).diagnostics.filter((x) => x.level !== "info")).toEqual([]);
    });
  }

  it("공유 링크로 회로를 주고받을 수 있다", () => {
    const d = SEED_POSTS[0].doc;
    expect(decodeCircuit(encodeCircuit(d))).toEqual(d);
    expect(decodeCircuit("not-a-circuit")).toBeNull();
  });
});

describe("BOM", () => {
  it("같은 규격을 묶고 계측기는 빼며 점퍼선 수를 센다", () => {
    const d = SEED_POSTS.find((p) => p.id === "seed-parallel-leds")!.doc;
    const rows = buildBom(d, simulate(d));
    const resistors = rows.find((r) => r.item === "저항")!;
    expect(resistors.qty).toBe(2);
    expect(resistors.refs).toEqual(["R1", "R2"]);
    expect(rows.at(-1)).toMatchObject({ item: "점퍼 와이어", qty: 6 });

    const meters = SEED_POSTS.find((p) => p.id === "seed-meters")!.doc;
    expect(buildBom(meters, simulate(meters)).some((r) => r.item === "전류계")).toBe(false);
  });

  it("LED 직렬 저항을 권장값과 비교한다", () => {
    const d = SEED_POSTS[0].doc;
    expect(ledResistorAdvice(d, simulate(d))).toEqual([expect.objectContaining({ ledId: "LED1", resistorId: "R1", suggested: 470, ok: true })]);
  });
});

import { describe, expect, it } from "vitest";
import { measureResistance } from "./circuit/measure";
import { simulate } from "./circuit/simulate";
import { EXAM, PLANS, POINTS } from "./curriculum";
import { canPlace } from "./editor/geometry";
import { routeWires } from "./editor/wiring";
import { FAULTS } from "./faults";
import { LESSONS, lessonsOf } from "./lessons";
import { LEVELS } from "./levels";
import { SINGLE_MISSION_ORDER } from "./missions";
import { PROJECTS } from "./projects";
import { QUIZZES } from "./quizzes";

const span = (d: ReturnType<(typeof FAULTS)[number]["doc"]>, id: string, a = 0, b = 1) => {
  const c = d.components.find((x) => x.id === id)!;
  const terms = Object.keys(simulate(d).nodeVoltages).filter((k) => k.startsWith(`${id}:`));
  return [c, terms[a], terms[b]] as const;
};

describe("연습 문제", () => {
  for (const [level, deck] of Object.entries(QUIZZES)) {
    it(`${level}: 12문제, 정답 번호가 보기 안에 있고 id가 겹치지 않는다`, () => {
      expect(deck!.length).toBeGreaterThanOrEqual(12);
      expect(new Set(deck!.map((q) => q.id)).size).toBe(deck!.length);
      for (const q of deck!) expect(q.answer).toBeLessThan(q.options.length);
      expect(deck!.length).toBeGreaterThanOrEqual(EXAM.size);
    });
  }
});

describe("승급 기준은 실제로 닿을 수 있고, 핵심 문제를 대부분 풀어야 닿는다", () => {
  const practice = (level: string) => (QUIZZES[level as keyof typeof QUIZZES]?.length ?? 0) * POINTS.practice;
  const lessonMax = (track: "sprout" | "kid") =>
    lessonsOf(track).reduce((sum, l) => sum + POINTS.lessonBuild + l.tasks.length * POINTS.lessonTask + (l.quiz ? POINTS.lessonQuiz : 0), 0);
  const max: Record<string, number> = {
    sprout: lessonMax("sprout") + practice("sprout"),
    kid: lessonMax("kid") + practice("kid"),
    apprentice: SINGLE_MISSION_ORDER.length * POINTS.mission + practice("apprentice"),
    maker: PROJECTS.length * POINTS.project + practice("maker"),
    engineer: FAULTS.length * POINTS.fault + practice("engineer"),
  };
  for (const l of LEVELS) {
    if (!PLANS[l.id].next) continue;
    it(`${l.name}: 기준 ${PLANS[l.id].threshold}점 / 최대 ${max[l.id]}점`, () => {
      expect(PLANS[l.id].threshold).toBeLessThanOrEqual(max[l.id]);
      // 연습 문제만으로는 승급할 수 없다
      expect(PLANS[l.id].threshold).toBeGreaterThan(practice(l.id));
      // 기준이 최대 점수의 70~90% 사이 (너무 쉽지도, 전부 풀어야 하지도 않게)
      expect(PLANS[l.id].threshold / max[l.id]).toBeGreaterThanOrEqual(0.7);
      expect(PLANS[l.id].threshold / max[l.id]).toBeLessThanOrEqual(0.9);
    });
  }
});

describe("고장 찾기", () => {
  for (const f of FAULTS) {
    it(`${f.title}: 회로가 깔끔하게 놓이고, 정답 부품이 회로에 있다`, () => {
      const d = f.doc();
      for (const c of d.components) expect(canPlace(d.components, c, c.id), c.id).toBe(true);
      expect(routeWires(d).every((r) => !r.fallback)).toBe(true);
      expect(d.components.some((c) => c.id === f.answer)).toBe(true);
    });
  }

  it("개방 고장은 전원 ON 상태에서 그 부품 양단에 전원 전압이 거의 다 걸린다", () => {
    for (const id of ["led-dark", "pilot-off", "mc-nostart", "lamp-one"]) {
      const f = FAULTS.find((x) => x.id === id)!;
      const d = f.doc();
      const [, a, b] = span(d, f.answer);
      const r = simulate(d);
      const supply = r.summary.voltage || Math.max(...d.components.map((c) => (c.type === "battery" ? c.properties.voltage : 0)));
      expect(Math.abs(r.nodeVoltages[a] - r.nodeVoltages[b]), id).toBeGreaterThan(supply * 0.9);
    }
  });

  it("단락 고장은 Ω 모드로 재면 거의 0Ω", () => {
    for (const id of ["motor-short", "led-burn", "divider-high"]) {
      const f = FAULTS.find((x) => x.id === id)!;
      const d = f.doc();
      const [, a, b] = span(d, f.answer);
      expect(measureResistance(d, a, b), id).toBeLessThan(1);
    }
  });

  it("Ω 모드: 정상 모터는 약 20Ω, 끊긴 곳은 OL", () => {
    const d = FAULTS.find((x) => x.id === "pilot-off")!.doc();
    expect(measureResistance(d, "SW1:1", "SW1:2")).toBeNull();
    expect(measureResistance(d, "PL1:1", "PL1:2")).toBeCloseTo(600, 0);
  });
});

describe("수업", () => {
  it("모든 수업에 '오늘 배운 것'이 있다", () => {
    for (const l of LESSONS) expect(l.summary.length).toBeGreaterThan(5);
  });
});

import { describe, expect, it } from "vitest";
import { simulate } from "./circuit/simulate";
import { canPlace } from "./editor/geometry";
import { routeWires } from "./editor/wiring";
import { endlessBatch, endlessLesson, sampleEndless } from "./endless";
import { lessonById, lessonKey, lessonsOf } from "./lessons";

describe("끝없는 수업", () => {
  const samples = sampleEndless(12);

  it("모든 주제·숫자에서 회로가 깔끔하고 경고가 없다", () => {
    for (const l of samples) {
      const d = l.target();
      for (const c of d.components) expect(canPlace(d.components, c, c.id), `${l.id} ${c.id}`).toBe(true);
      expect(routeWires(d).every((r) => !r.fallback), l.id).toBe(true);
      expect(simulate(d, { idealBattery: true }).diagnostics.filter((x) => x.level !== "info"), l.id).toEqual([]);
    }
  });

  it("첫 실험은 시작 회로에서 아직 풀리지 않았고, 퀴즈는 보기 3개 중 정답 하나", () => {
    for (const l of samples) {
      const d = l.target();
      expect(l.tasks[0].check(d, simulate(d, { idealBattery: true })), l.id).toBe(false);
      expect(l.quiz!.options).toHaveLength(3);
      expect(new Set(l.quiz!.options.map((o) => o.text)).size).toBe(3);
      expect(l.quiz!.options.filter((o) => o.correct)).toHaveLength(1);
    }
  });

  it("id만으로 같은 수업을 다시 만든다", () => {
    const l = endlessLesson("gen-watt-7")!;
    expect(lessonById("gen-watt-7")?.quiz?.question).toBe(l.quiz?.question);
    expect(endlessLesson("gen-nope-1")).toBeUndefined();
  });

  it("묶음은 안 배운 주제부터, 다음 묶음은 덜 배운 주제로 새로 만든다", () => {
    const cleared: Record<string, string> = {};
    let t = 0;
    const stamp = () => new Date(2026, 0, 1, 0, t++).toISOString();
    for (const l of lessonsOf("sprout")) cleared[lessonKey(l)] = stamp();

    const first = endlessBatch("sprout", cleared, 1, 5).map((id) => lessonById(id)!);
    expect(first).toHaveLength(5);
    // 정해진 수업에 없던 주제 3개가 "처음 배워요"로 먼저
    expect(first.slice(0, 3).map((l) => `${l.endless!.kind}:${l.endless!.topic}`)).toEqual([
      "new:누름 버튼",
      "new:삐— 부저",
      "new:꼬마전구 두 개",
    ]);
    expect(first[3].endless!.kind).toBe("review");
    for (const l of first) cleared[lessonKey(l)] = stamp();

    const second = endlessBatch("sprout", cleared, 2, 5);
    expect(new Set([...first.map((l) => l.id), ...second]).size).toBe(10);
    // 첫 묶음에서 안 나온 주제가 다음 묶음 앞쪽에
    expect(second.slice(0, 3).map((id) => lessonById(id)!.endless!.topic)).toEqual(["저항", "스위치", "전력"]);
  });
});

describe("끝없는 연습 문제", () => {
  it("모든 수준에서 보기 3개 이상, 중복 없는 계산 문제가 계속 나온다", async () => {
    const { endlessQuestion } = await import("./quizzes");
    for (const level of ["sprout", "kid", "apprentice", "maker", "engineer", "pro"] as const) {
      const qs = Array.from({ length: 300 }, (_, i) => endlessQuestion(level, i + 1));
      for (const q of qs) {
        expect(q.options.length, q.q).toBeGreaterThanOrEqual(3);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options[q.answer]).toBeDefined();
      }
      expect(new Set(qs.map((q) => q.q)).size).toBeGreaterThan(5);
    }
  });
});

describe("다른 문제 더 풀기", () => {
  it("안 풀고 넘겨도 다음 묶음은 다른 주제부터 나온다", () => {
    const cleared = Object.fromEntries(lessonsOf("sprout").map((l, i) => [lessonKey(l), `2026-01-0${i + 1}`]));
    const first = endlessBatch("sprout", cleared, 1, 5);
    const second = endlessBatch("sprout", cleared, 2, 5, first);
    const topic = (id: string) => lessonById(id)!.endless!.topic;
    expect(second.slice(0, 3).map(topic).some((t) => first.map(topic).includes(t))).toBe(false);
  });
});

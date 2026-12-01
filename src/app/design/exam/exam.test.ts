import { describe, expect, it } from "vitest";
import { MISTAKES, Q01, validateExam, withMistakes } from "./exam";

describe("전기기능사 01번 배선 검증", () => {
  it("원본 네트리스트는 6/6 통과", () => {
    expect(validateExam(Q01).score).toBe("6/6");
  });
  for (const m of MISTAKES) {
    it(`${m.label} → ${m.rule}만 실패`, () => {
      const res = validateExam(withMistakes(Q01, [m.drop]));
      expect(res.rules.filter((r) => !r.pass).map((r) => r.id)).toEqual([m.rule]);
    });
  }
});

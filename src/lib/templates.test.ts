import { describe, expect, it } from "vitest";
import { canPlace } from "./editor/geometry";
import { routeWires } from "./editor/wiring";
import { simulate } from "./circuit/simulate";
import { MISSIONS } from "./missions";
import { TEMPLATES } from "./templates";

describe("예제 회로", () => {
  for (const t of TEMPLATES) {
    it(`${t.title}: 겹치지 않게 배치되고, 배선이 모두 라우팅되며, 오류·경고가 없다`, () => {
      const doc = t.build();
      for (const c of doc.components) expect(canPlace(doc.components, c, c.id)).toBe(true);
      const routed = routeWires(doc);
      expect(routed).toHaveLength(doc.wires.length);
      expect(routed.every((r) => !r.fallback)).toBe(true);
      const result = simulate(doc);
      expect(result.diagnostics.filter((d) => d.level !== "info")).toEqual([]);
    });
  }

  it("미션의 추천 예제는 해당 미션을 통과한다", () => {
    for (const m of MISSIONS) {
      if (!m.template) continue;
      const doc = TEMPLATES.find((t) => t.id === m.template)!.build();
      if (m.id === "buzzer") {
        // 초인종은 버튼을 눌러야 울린다
        const pressed = {
          ...doc,
          components: doc.components.map((c) => (c.type === "pushButton" ? { ...c, properties: { pressed: true } } : c)),
        };
        expect(m.check(pressed, simulate(pressed)), m.id).toBe(true);
        continue;
      }
      expect(m.check(doc, simulate(doc)), m.id).toBe(true);
    }
  });
});

import { simulate } from "./simulate";
import type { AnyComponent, CircuitDoc } from "./types";

/**
 * 테스터기 저항 측정: 실제처럼 전원을 빼고(배터리를 회로에서 분리) 두 리드 사이에 시험 전압을 걸어 R = V ÷ I.
 * 스위치·접점 상태와 숨은 고장은 그대로 반영된다. 끊겨 있으면 null (OL).
 */
export function measureResistance(doc: CircuitDoc, a: string, b: string): number | null {
  if (a === b) return 0;
  const batteries = new Set(doc.components.filter((c) => c.type === "battery").map((c) => c.id));
  const [ca, ta] = a.split(":");
  const [cb, tb] = b.split(":");
  if (batteries.has(ca) || batteries.has(cb)) return null;
  const probe = { id: "__OHM", type: "battery", x: 0, y: 0, rot: 0, properties: { voltage: 1.5 } } as AnyComponent;
  const result = simulate(
    {
      components: [...doc.components.filter((c) => !batteries.has(c.id)), probe],
      wires: [
        ...doc.wires.filter((w) => !batteries.has(w.from.component) && !batteries.has(w.to.component)),
        { id: "__a", from: { component: "__OHM", terminal: "+" }, to: { component: ca, terminal: ta } },
        { id: "__b", from: { component: "__OHM", terminal: "-" }, to: { component: cb, terminal: tb } },
      ],
    },
    { idealBattery: true },
  );
  const i = result.components.__OHM?.current ?? 0;
  if (i < 1.5 / 20e6) return null;
  return 1.5 / i;
}

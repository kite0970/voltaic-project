import { describe, expect, it } from "vitest";
import { simulate } from "@/lib/circuit/simulate";
import { encodeCircuit } from "@/lib/community";
import { doc, part, wires } from "@/lib/templates";
import { emptyDoc, useEditor } from "@/store/editor";
import { attachVoltaicBridge, buildEmbedUrl } from "./bridge";

describe("외부 웹사이트 연동 브릿지 (bridge.ts)", () => {
  it("buildEmbedUrl은 현재 회로를 포함한 /3d 임베드 URL을 생성한다", () => {
    const sample = doc([part("battery", "BT1", 10, 10, { voltage: 9 }), part("led", "LED1", 20, 10)], wires("BT1:+ LED1:A"));
    const url = buildEmbedUrl(sample, { embed: true, readonly: true });
    expect(url).toContain("/3d?");
    expect(url).toContain("embed=1");
    expect(url).toContain("readonly=1");
    expect(url).toContain(`c=${encodeCircuit(sample)}`);
  });

  it("postMessage 명령(voltaic:add-component, voltaic:connect, voltaic:set-props, voltaic:clear)으로 회로를 조작할 수 있다", () => {
    useEditor.getState().loadDoc(emptyDoc());

    const handlers: ((ev: MessageEvent) => void)[] = [];
    const origWindow = globalThis.window;
    globalThis.window = {
      location: { origin: "http://localhost:3000" },
      addEventListener: (_type: string, fn: (ev: MessageEvent) => void) => handlers.push(fn),
      removeEventListener: () => {},
      parent: { postMessage: () => {} },
    } as unknown as Window & typeof globalThis;

    try {
      const detach = attachVoltaicBridge(() => simulate(useEditor.getState().doc));
      const dispatch = (data: unknown) => handlers.forEach((h) => h({ data, origin: "http://example.com" } as MessageEvent));

      dispatch({ type: "voltaic:add-component", componentType: "battery", x: 10, y: 10 });
      dispatch({ type: "voltaic:add-component", componentType: "resistor", x: 20, y: 10 });
      dispatch({ type: "voltaic:add-component", componentType: "led", x: 30, y: 10 });
      expect(useEditor.getState().doc.components.map((c) => c.id)).toEqual(["BT1", "R1", "LED1"]);

      dispatch({ type: "voltaic:connect", from: { component: "BT1", terminal: "+" }, to: { component: "R1", terminal: "1" } });
      dispatch({ type: "voltaic:connect", from: { component: "R1", terminal: "2" }, to: { component: "LED1", terminal: "A" } });
      dispatch({ type: "voltaic:connect", from: { component: "LED1", terminal: "K" }, to: { component: "BT1", terminal: "-" } });
      expect(useEditor.getState().doc.wires.length).toBe(3);

      dispatch({ type: "voltaic:set-props", id: "R1", properties: { resistance: 470 } });
      const r1 = useEditor.getState().doc.components.find((c) => c.id === "R1");
      expect(r1?.type === "resistor" && r1.properties.resistance).toBe(470);

      const sim = simulate(useEditor.getState().doc);
      expect(sim.status).toBe("ok");
      expect(sim.components.LED1.brightness).toBeGreaterThan(0.5);

      dispatch({ type: "voltaic:clear" });
      expect(useEditor.getState().doc.components.length).toBe(0);
      detach();
    } finally {
      globalThis.window = origWindow;
    }
  });
});

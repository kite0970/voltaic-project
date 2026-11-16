import { describe, expect, it } from "vitest";
import { CATALOG } from "./circuit/catalog";
import { simulate } from "./circuit/simulate";
import type { AnyComponent, CircuitDoc, ComponentType, PartProperties, TerminalRef } from "./circuit/types";
import { coach } from "./coach";

function part<T extends ComponentType>(type: T, id: string, props: Partial<PartProperties[T]> = {}): AnyComponent {
  return { id, type, x: 0, y: 0, rot: 0, properties: { ...CATALOG[type].defaults, ...props } } as AnyComponent;
}

function doc(components: AnyComponent[], ...pairs: string[]): CircuitDoc {
  return {
    schemaVersion: 3,
    components,
    wires: pairs.map((p, i) => {
      const [from, to] = p.split(" ").map((s) => {
        const [component, terminal] = s.split(":");
        return { component, terminal };
      });
      return { id: `w${i}`, from, to };
    }),
  };
}

const run = (d: CircuitDoc, pending: TerminalRef | null = null) => coach(d, simulate(d), pending);

describe("자유 만들기 가이드", () => {
  it("빈 회로판 → 1단계 배터리 추천", () => {
    const s = run(doc([]));
    expect(s.step).toBe(0);
    expect(s.palette).toEqual(["battery"]);
  });

  it("배터리만 → 2단계 출력 부품 추천", () => {
    expect(run(doc([part("battery", "BT1")])).step).toBe(1);
  });

  it("배터리 + LED → 저항부터 권한다 (9V면 470Ω)", () => {
    const s = run(doc([part("battery", "BT1"), part("led", "LED1")]));
    expect(s.action).toMatchObject({ kind: "add", type: "resistor", props: { resistance: 470 } });
  });

  it("부품이 다 놓이면 배터리 + 부터 단자 순서대로 안내", () => {
    const parts = [part("battery", "BT1"), part("resistor", "R1", { resistance: 470 }), part("led", "LED1")];
    let s = run(doc(parts));
    expect(s.step).toBe(2);
    expect(s.terminals).toEqual(["BT1:+", "R1:1"]);

    s = run(doc(parts), { component: "BT1", terminal: "+" });
    expect(s.terminals).toEqual(["R1:1"]);

    s = run(doc(parts, "BT1:+ R1:1"));
    expect(s.terminals).toEqual(["R1:2", "LED1:A"]);

    s = run(doc(parts, "BT1:+ R1:1", "R1:2 LED1:A"));
    expect(s.step).toBe(3);
    expect(s.terminals).toEqual(["LED1:K", "BT1:-"]);

    s = run(doc(parts, "BT1:+ R1:1", "R1:2 LED1:A", "LED1:K BT1:-"));
    expect(s.tone).toBe("success");
    expect(s.palette).toEqual(["slideSwitch"]);
  });

  it("완성된 회로에 스위치를 추가하면 '끼워 넣기'를 제안", () => {
    const d = doc(
      [part("battery", "BT1"), part("resistor", "R1", { resistance: 470 }), part("led", "LED1"), part("slideSwitch", "SW1")],
      "BT1:+ R1:1",
      "R1:2 LED1:A",
      "LED1:K BT1:-",
    );
    expect(run(d).action).toMatchObject({ kind: "insert", id: "SW1", wireId: "w0" });
  });

  it("LED를 거꾸로 연결하면 방향 뒤집기를 제안", () => {
    const d = doc(
      [part("battery", "BT1"), part("resistor", "R1", { resistance: 470 }), part("led", "LED1")],
      "BT1:+ R1:1",
      "R1:2 LED1:K",
      "LED1:A BT1:-",
    );
    expect(run(d).action).toMatchObject({ kind: "flip", id: "LED1" });
  });

  it("9V에 서보를 놓으면 6V로 바꾸기를 제안", () => {
    const s = run(doc([part("battery", "BT1"), part("servo", "SV1")]));
    expect(s.action).toMatchObject({ kind: "setProps", patch: { voltage: 6 } });
  });

  it("스위치가 꺼져 있으면 켜기를 제안", () => {
    const d = doc(
      [part("battery", "BT1", { voltage: 6 }), part("slideSwitch", "SW1", { on: false }), part("dcMotor", "M1")],
      "BT1:+ SW1:1",
      "SW1:2 M1:+",
      "M1:- BT1:-",
    );
    expect(run(d).action).toMatchObject({ kind: "setProps", id: "SW1", patch: { on: true } });
  });
});

describe("가이드와 진단의 일관성", () => {
  it("저항 없이 이미 연결된 LED는 '저항 놓기' 대신 '보호 저항 추가'를 제안", () => {
    const d = doc([part("battery", "BT1"), part("led", "LED1")], "BT1:+ LED1:A", "LED1:K BT1:-");
    expect(run(d).action).toMatchObject({ kind: "protect", ledId: "LED1", ohms: 470 });
  });
});

describe("회색 가이드 선", () => {
  it("남은 연결 전체를 점선 후보로 돌려준다", () => {
    const parts = [part("battery", "BT1"), part("resistor", "R1", { resistance: 470 }), part("led", "LED1")];
    expect(run(doc(parts, "BT1:+ R1:1")).ghostWires).toEqual([
      ["R1:2", "LED1:A"],
      ["LED1:K", "BT1:-"],
    ]);
  });

  it("끼워 넣기는 끊을 전선과 새 연결 두 개를 보여준다", () => {
    const d = doc(
      [part("battery", "BT1"), part("resistor", "R1", { resistance: 470 }), part("led", "LED1"), part("slideSwitch", "SW1")],
      "BT1:+ R1:1",
      "R1:2 LED1:A",
      "LED1:K BT1:-",
    );
    const s = run(d);
    expect(s.cutWire).toBe("w0");
    expect(s.ghostWires).toEqual([
      ["BT1:+", "SW1:1"],
      ["SW1:2", "R1:1"],
    ]);
  });
});

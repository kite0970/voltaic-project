import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog";
import { simulate } from "./simulate";
import type { AnyComponent, ComponentType, PartProperties, Wire } from "./types";

function part<T extends ComponentType>(type: T, id: string, props: Partial<PartProperties[T]> = {}): AnyComponent {
  return {
    id,
    type,
    x: 0,
    y: 0,
    rot: 0,
    properties: { ...CATALOG[type].defaults, ...props },
  } as AnyComponent;
}

/** "bat:+ r:1" 형식의 배선 목록 */
function wires(...pairs: string[]): Wire[] {
  return pairs.map((p, i) => {
    const [a, b] = p.split(" ").map((s) => {
      const [component, terminal] = s.split(":");
      return { component, terminal };
    });
    return { id: `w${i}`, from: a, to: b };
  });
}

const codes = (r: ReturnType<typeof simulate>) => r.diagnostics.map((d) => d.code);

describe("simulate", () => {
  it("9V + 저항(470Ω) + 빨강 LED 직렬: I = (9 - 2) / (470 + 10 + 1.5)", () => {
    const r = simulate({
      components: [part("battery", "bat"), part("resistor", "r", { resistance: 470 }), part("led", "led")],
      wires: wires("bat:+ r:1", "r:2 led:A", "led:K bat:-"),
    });
    const expected = 7 / 481.5;
    expect(r.components.led.current).toBeCloseTo(expected, 5);
    expect(r.components.bat.current).toBeCloseTo(expected, 5);
    expect(r.components.led.brightness).toBeCloseTo(expected / 0.02, 3);
    expect(r.status).toBe("ok");
  });

  it("저항 없이 LED를 9V에 직결하면 소손 경고", () => {
    const r = simulate({
      components: [part("battery", "bat"), part("led", "led")],
      wires: wires("bat:+ led:A", "led:K bat:-"),
    });
    // (9 - 2) / (10 + 1.5) ≈ 609mA
    expect(r.components.led.current).toBeCloseTo(7 / 11.5, 4);
    // 배터리 과부하도 함께 뜨지만, 원인인 LED 진단이 먼저 와야 해결 버튼이 보인다
    expect(codes(r)[0]).toBe("led-burnout");
    expect(r.status).toBe("warning");
  });

  it("LED를 거꾸로 꽂으면 전류 0 + 방향 경고", () => {
    const r = simulate({
      components: [part("battery", "bat"), part("resistor", "r", { resistance: 470 }), part("led", "led")],
      wires: wires("bat:+ r:1", "r:2 led:K", "led:A bat:-"),
    });
    expect(Math.abs(r.components.led.current)).toBeLessThan(1e-6);
    expect(codes(r)).toContain("led-reversed");
  });

  it("병렬 모터 2개: 각 모터 전류가 같고 합이 배터리 전류", () => {
    const r = simulate({
      components: [part("battery", "bat", { voltage: 3 }), part("dcMotor", "m1"), part("dcMotor", "m2")],
      wires: wires("bat:+ m1:+", "bat:+ m2:+", "m1:- bat:-", "m2:- bat:-"),
    });
    // 20Ω ∥ 20Ω = 10Ω, 내부저항 0.3Ω
    const total = 3 / 10.3;
    expect(r.components.bat.current).toBeCloseTo(total, 5);
    expect(r.components.m1.current).toBeCloseTo(total / 2, 5);
    expect(r.summary.resistance).toBeCloseTo(10, 3);
  });

  it("병렬 LED (빨강 + 파랑) 공통 저항: Vf 낮은 빨강만 켜진다", () => {
    const r = simulate({
      components: [
        part("battery", "bat"),
        part("resistor", "r", { resistance: 470 }),
        part("led", "red", { color: "red" }),
        part("led", "blue", { color: "blue" }),
      ],
      wires: wires("bat:+ r:1", "r:2 red:A", "r:2 blue:A", "red:K bat:-", "blue:K bat:-"),
    });
    expect(r.components.red.current).toBeGreaterThan(0.01);
    expect(r.components.blue.brightness).toBe(0);
  });

  it("스위치를 끄면 오류가 아니라 '회로 열림' 안내", () => {
    const r = simulate({
      components: [part("battery", "bat"), part("slideSwitch", "sw", { on: false }), part("dcMotor", "m")],
      wires: wires("bat:+ sw:1", "sw:2 m:+", "m:- bat:-"),
    });
    expect(r.status).toBe("info");
    expect(codes(r)).toEqual(["circuit-off"]);
  });

  it("단자 하나가 비어 있으면 미연결 오류", () => {
    const r = simulate({
      components: [part("battery", "bat"), part("dcMotor", "m")],
      wires: wires("bat:+ m:+"),
    });
    expect(r.status).toBe("error");
    expect(codes(r)).toContain("unconnected");
  });

  it("배터리 양단을 스위치로만 연결하면 단락", () => {
    const r = simulate({
      components: [part("battery", "bat"), part("slideSwitch", "sw")],
      wires: wires("bat:+ sw:1", "sw:2 bat:-"),
    });
    expect(codes(r)).toContain("short-circuit");
    expect(r.status).toBe("error");
  });

  it("단락 회로에 1A 퓨즈가 있으면 퓨즈가 끊어지고 전류가 멈춘다", () => {
    const r = simulate({
      components: [part("battery", "bat"), part("fuse", "f", { rating: 1 })],
      wires: wires("bat:+ f:1", "f:2 bat:-"),
    });
    expect(r.newlyBlownFuses).toEqual(["f"]);
    expect(r.components.f.blown).toBe(true);
    expect(r.components.bat.current).toBeLessThan(1e-6);
    expect(codes(r)).toEqual(expect.arrayContaining(["fuse-blown", "circuit-off"]));
    expect(codes(r)).not.toContain("short-circuit");
  });

  it("서보를 9V에 직결하면 전압 범위 경고, SIG 미연결은 오류 아님", () => {
    const r = simulate({
      components: [part("battery", "bat"), part("servo", "s")],
      wires: wires("bat:+ s:V+", "s:GND bat:-"),
    });
    expect(codes(r)).toEqual(["servo-voltage"]);
  });

  it("CDS: 어두우면 LED 전류가 거의 0, 밝으면 흐른다", () => {
    const circuit = (light: number) =>
      simulate({
        components: [part("battery", "bat"), part("cds", "cds", { light }), part("led", "led")],
        wires: wires("bat:+ cds:1", "cds:2 led:A", "led:K bat:-"),
      });
    expect(circuit(0).components.led.current).toBeLessThan(1e-5); // 1MΩ
    expect(circuit(100).components.led.current).toBeCloseTo(7 / (1000 + 10 + 1.5), 5); // 1kΩ
  });

  it("가변저항 1–W 구간만 사용: 노브 위치에 따라 전류가 바뀐다", () => {
    const led = (wiper: number) =>
      simulate({
        components: [part("battery", "bat"), part("potentiometer", "pot", { total: 1000, wiper }), part("led", "led")],
        wires: wires("bat:+ pot:1", "pot:W led:A", "led:K bat:-"),
      }).components.led.current;
    expect(led(0.5)).toBeCloseTo(7 / (500 + 10 + 1.5), 5);
    expect(led(0.9)).toBeLessThan(led(0.5));
  });

  it("부저: 정방향이면 소리, 역방향이면 전류 0 + 방향 경고", () => {
    const run = (forward: boolean) =>
      simulate({
        components: [part("battery", "bat", { voltage: 6 }), part("buzzer", "bz")],
        wires: forward ? wires("bat:+ bz:+", "bz:- bat:-") : wires("bat:+ bz:-", "bz:+ bat:-"),
      });
    const fwd = run(true);
    expect(fwd.components.bz.sounding).toBe(true);
    expect(fwd.components.bz.current).toBeCloseTo(6 / (170 + 0.6), 5);
    const rev = run(false);
    expect(rev.components.bz.sounding).toBe(false);
    expect(codes(rev)).toContain("buzzer-reversed");
  });

  it("6V 배터리 + 서보는 정상, 단자별 유입 전류 합은 0", () => {
    const r = simulate({
      components: [part("battery", "bat", { voltage: 6 }), part("servo", "s")],
      wires: wires("bat:+ s:V+", "s:GND bat:-"),
    });
    expect(r.status).toBe("ok");
    expect(r.components.s.powered).toBe(true);
    const inflow = Object.values(r.components.s.inflow).reduce((a, b) => a + b, 0);
    expect(inflow).toBeCloseTo(0, 9);
  });

  it("배터리가 없으면 전원 없음 오류", () => {
    const r = simulate({ components: [part("dcMotor", "m")], wires: [] });
    expect(codes(r)).toContain("no-power");
  });
});

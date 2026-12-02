import { describe, expect, it } from "vitest";
import { DEFAULT_SETUP, SCENARIOS, diagnose, simulate, step } from "./circuit";

describe("손전등 회로 계산", () => {
  it("9V · 470Ω · LED는 BreadBai 검증값(14.8mA, Vf 2.01V, 단자 8.97V)과 맞는다", () => {
    const r = simulate(DEFAULT_SETUP);
    expect(r.iLoad * 1000).toBeCloseTo(14.8, 0);
    expect(r.vTerminal).toBeCloseTo(8.97, 1);
    expect(diagnose(DEFAULT_SETUP, r)[0].code).toBe("ok");
  });

  it("스위치를 끄면 전기가 흐르지 않는다", () => {
    const s = { ...DEFAULT_SETUP, switchOn: false };
    const r = simulate(s);
    expect(r.flowing).toBe(false);
    expect(diagnose(s, r)[0].code).toBe("switch-off");
  });

  it("1.5V로는 LED가 켜지지 않는다", () => {
    const s = { ...DEFAULT_SETUP, volts: 1.5 as const };
    expect(diagnose(s, simulate(s))[0].code).toBe("too-weak");
  });

  it("LED를 거꾸로 꽂으면 3V에서는 경고, 9V에서는 위험", () => {
    const low = { ...DEFAULT_SETUP, volts: 3 as const, reversed: true };
    expect(diagnose(low, simulate(low))[0].code).toBe("led-reverse");
    const high = { ...DEFAULT_SETUP, reversed: true };
    expect(diagnose(high, simulate(high))[0].code).toBe("led-reverse-high");
  });

  const expected: Record<string, string> = {
    short: "short",
    "no-resistor": "burned",
    "led-reverse": "led-reverse-high",
    "lamp-over": "burned",
    "res-hot": "res-burn",
    "led-bright": "led-bright",
  };
  for (const sc of SCENARIOS.filter((x) => x.setup)) {
    it(`위험 테스트 '${sc.title}'는 ${expected[sc.id]}로 진단된다`, () => {
      const { issues } = step(sc.setup!);
      expect(issues.map((i) => i.code)).toContain(expected[sc.id]);
    });
  }

  it("합선이면 몇 암페어가 흐른다", () => {
    const r = simulate({ ...DEFAULT_SETUP, short: true });
    expect(r.iShort).toBeGreaterThan(3);
  });
});

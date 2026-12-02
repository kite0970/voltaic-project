import { describe, expect, it } from "vitest";
import { E12_VALUES, roundUpE12, suggestLedResistor } from "./advice";

describe("advice", () => {
  it("E12 올림", () => {
    expect(roundUpE12(466.7)).toBe(470);
    expect(roundUpE12(470)).toBe(470);
    expect(roundUpE12(83)).toBe(100);
    expect(roundUpE12(12.5)).toBe(15);
  });

  it("LED 보호 저항 추천", () => {
    expect(suggestLedResistor(9, "red")).toBe(470); // (9-2)/15mA = 467
    expect(suggestLedResistor(3, "blue")).toBeNull();
    expect(suggestLedResistor(6, "blue")).toBe(220); // (6-3)/15mA = 200
  });

  it("슬라이더용 값 목록은 10Ω~100kΩ 오름차순", () => {
    expect(E12_VALUES[0]).toBe(10);
    expect(E12_VALUES.at(-1)).toBe(100_000);
    expect([...E12_VALUES].sort((a, b) => a - b)).toEqual(E12_VALUES);
  });
});

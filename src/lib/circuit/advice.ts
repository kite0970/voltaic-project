import { LED_VF } from "./catalog";
import type { LedColor } from "./types";

export const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82] as const;

/** 10Ω ~ 100kΩ 범위의 E12 표준 저항값 (인스펙터 슬라이더용) */
export const E12_VALUES: number[] = [1, 10, 100, 1000]
  .flatMap((decade) => E12.map((v) => v * decade))
  .concat(100_000);

/** r 이상인 가장 작은 E12 표준값 */
export function roundUpE12(r: number): number {
  const decade = 10 ** Math.floor(Math.log10(r));
  for (const v of E12) {
    const candidate = (v / 10) * decade;
    if (candidate >= r - 1e-9) return Math.round(candidate * 1000) / 1000;
  }
  return decade * 10;
}

/** LED를 목표 전류(기본 15mA)로 켜기 위한 보호 저항. 전원이 Vf 이하이면 null */
export function suggestLedResistor(supplyV: number, color: LedColor, targetA = 0.015): number | null {
  const drop = supplyV - LED_VF[color];
  if (drop <= 0) return null;
  return roundUpE12(drop / targetA);
}

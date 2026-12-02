/**
 * 게임형 수준의 "전기 레벨". 문제를 하나 풀 때마다 전기(Wh)가 적립되고,
 * 모은 전기가 다음 가전의 하루 사용량에 닿으면 그 가전 캐릭터로 레벨 업한다.
 * 값은 가정용 평균 사용 시간 기준 근사치.
 */

export interface Appliance {
  level: number;
  name: string;
  emoji: string;
  /** 켜져 있을 때 쓰는 힘 (W) */
  watts: number;
  /** 하루 사용 시간 */
  hoursPerDay: number;
  /** 하루 전기 먹는 양 (Wh) = 레벨 수치 */
  whPerDay: number;
  fact: string;
}

const appliance = (level: number, name: string, emoji: string, watts: number, hoursPerDay: number, fact: string): Appliance => ({
  level,
  name,
  emoji,
  watts,
  hoursPerDay,
  whPerDay: watts * hoursPerDay,
  fact,
});

export const APPLIANCES: Appliance[] = [
  appliance(1, "깜빡깜빡 전구", "💡", 0.05, 8, "LED 꼬마 불빛은 전기를 아주 조금만 먹어요. 밤새 켜 둬도 0.4Wh!"),
  appliance(2, "미니 선풍기", "🌀", 2, 5, "손 선풍기는 2W쯤 써요. 전구보다 40배 힘이 세요."),
  appliance(3, "전자레인지", "🍿", 1000, 0.25, "힘(W)은 1,000W로 아주 세지만, 하루에 15분만 일해요."),
  appliance(4, "냉장고", "🧊", 42, 24, "힘은 전자레인지보다 약하지만 하루 종일 쉬지 않고 일해서, 하루 전기는 전자레인지의 4배를 먹어요!"),
  appliance(5, "에어컨", "❄️", 1500, 6, "여름철 전기 먹는 대장! 6시간만 켜도 냉장고 9일 치 전기를 써요."),
  appliance(6, "전기차", "🚗", 7000, 7, "집에서 7시간 충전하면 49,000Wh. 깜빡깜빡 전구를 매일 밤 300년 넘게 켤 수 있는 양이에요."),
];

export const MAX_LEVEL = APPLIANCES.length;

/** 한 레벨을 오르는 데 필요한 문제 수 */
export const PROBLEMS_PER_LEVEL = 8;

/** 문제를 count개 풀었을 때의 레벨 (1부터) */
export function levelAt(count: number) {
  return Math.min(MAX_LEVEL, 1 + Math.floor(count / PROBLEMS_PER_LEVEL));
}

/** 문제를 count개 풀었을 때 모은 전기량(Wh). 레벨 사이에서는 다음 가전까지 고르게 늘어난다 */
export function energyAt(count: number) {
  const level = levelAt(count);
  const here = APPLIANCES[level - 1].whPerDay;
  if (level === MAX_LEVEL) return here;
  const next = APPLIANCES[level].whPerDay;
  return here + ((next - here) * (count % PROBLEMS_PER_LEVEL)) / PROBLEMS_PER_LEVEL;
}

export const applianceAt = (level: number) => APPLIANCES[Math.min(MAX_LEVEL, Math.max(1, level)) - 1];

/** "전구 몇 개만큼" 비교 (레벨 1 대비) */
export function timesOfBulb(a: Appliance) {
  return Math.round(a.whPerDay / APPLIANCES[0].whPerDay);
}

export function fmtWh(wh: number) {
  return wh < 10 ? `${Number(wh.toFixed(1))}Wh` : `${Math.round(wh).toLocaleString("ko-KR")}Wh`;
}

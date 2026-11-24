/**
 * 사용자 수준별 화면 구성. 아래로 갈수록 도움은 줄고 실무 도구가 늘어난다.
 * 게임 요소(캐릭터·가전 레벨)는 playful 수준에서만 쓴다.
 */

export type LevelId = "sprout" | "kid" | "apprentice" | "maker" | "engineer" | "pro";

/** 왼쪽 패널의 학습 방식 */
export type LearnMode = "lessons" | "single-mission" | "projects" | "drawings";

export interface LevelSpec {
  id: LevelId;
  /** 기존 수준 이름 (왕초보 ~ 전문가) */
  tier: string;
  name: string;
  /** 게임형 수준만 이모지 배지를 쓴다 */
  badge?: string;
  /** 본인이 고를 때 읽는 한 줄 */
  who: string;
  /** 고르면 무엇을 하게 되는지 */
  gets: string;
  learn: LearnMode;
  playful: boolean;
  /** 표시 설정 기본값 */
  defaults: { guidePanel: boolean; guideLines: boolean };
}

export const LEVELS: LevelSpec[] = [
  {
    id: "sprout",
    tier: "왕초보",
    name: "새싹 탐험가",
    badge: "🌱",
    who: "전기는 하나도 몰라요. 전압이 뭔지도 처음 들어요",
    gets: "완성 그림을 보고 따라 만들면서 전압·전류·저항을 하나씩 배워요",
    learn: "lessons",
    playful: true,
    defaults: { guidePanel: true, guideLines: true },
  },
  {
    id: "kid",
    tier: "초보",
    name: "꼬마 발명가",
    badge: "🐣",
    who: "건전지와 전구는 알아요. 직접 만들어 본 적은 없어요",
    gets: "손전등·선풍기·초인종을 그림 보며 따라 만들어요",
    learn: "lessons",
    playful: true,
    defaults: { guidePanel: true, guideLines: true },
  },
  {
    id: "apprentice",
    tier: "중초보",
    name: "견습 메이커",
    badge: "🔰",
    who: "따라 만들기는 해 봤어요. 이제 혼자 풀어 보고 싶어요",
    gets: "미션을 한 개씩 풀어요. 막히면 회색 점선 힌트가 나타나요",
    learn: "single-mission",
    playful: true,
    defaults: { guidePanel: false, guideLines: false },
  },
  {
    id: "maker",
    tier: "중급",
    name: "메이커",
    who: "직렬·병렬을 알고 회로를 스스로 꾸밀 수 있어요",
    gets: "도면 보고 만드는 실무 과제(전기기능사·산업기사 실기 수준), 예제 파일, 회로 광장",
    learn: "projects",
    playful: false,
    defaults: { guidePanel: false, guideLines: false },
  },
  {
    id: "engineer",
    tier: "준전문가",
    name: "엔지니어",
    who: "옴의 법칙으로 직접 설계해요. 도움은 필요할 때만",
    gets: "릴레이·타이머·셀렉터까지 전체 부품, 테스터기, 실제 도면 자료실",
    learn: "drawings",
    playful: false,
    defaults: { guidePanel: false, guideLines: false },
  },
  {
    id: "pro",
    tier: "전문가",
    name: "프로",
    who: "전기회로를 자유자재로 다룰 수 있어요",
    gets: "실무형 회로도에서 바로 시작, 실시간 계측, 저항 자동 계산, BOM, 도면 자료실",
    learn: "drawings",
    playful: false,
    defaults: { guidePanel: false, guideLines: false },
  },
];

/** 게임형 수준에서 숨기는 산업용 부품 */
export const INDUSTRIAL_PARTS = [
  "relay",
  "timer",
  "selectorSwitch",
  "pilotLamp",
  "alarm",
  "emergencyStop",
  "limitSwitch",
  "breaker",
  "capacitor",
  "contactor",
  "thermalRelay",
  "terminalBlock",
  "arduinoUno",
  "mfrc522",
  "keypad4x4",
  "lcd1602",
] as const;

export const levelSpec = (id: LevelId) => LEVELS.find((l) => l.id === id)!;

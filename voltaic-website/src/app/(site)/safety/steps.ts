import type { Tab } from "../SubNav";

/** 4단계 안의 순서. 한 번에 한 단계만 보이고, 다음 단계 버튼으로 넘어간다 */
export const SAFETY_STEPS: Tab[] = [
  { id: "object", label: "제품 선택" },
  { id: "wiring", label: "전선 배선하기", need: "object" },
  { id: "open", label: "커버 분리와 부품 넣기", need: "wired" },
];

import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav, type Tab } from "../SubNav";
import SafetyView from "./SafetyView";

export const metadata: Metadata = { title: "제품 분리 및 회로 넣기 | Volume. 1" };

const TABS: Tab[] = [
  { id: "object", label: "제품 선택" },
  { id: "open", label: "커버 분리", need: "object" },
  { id: "board", label: "회로 직접 연결", need: "opened" },
  { id: "mistakes", label: "회로 점검 결과", need: "objectRan" },
  { id: "insert", label: "하우징에 넣기", need: "objectRan" },
];

export default function SafetyPage() {
  return (
    <>
      <PageHead
        eyebrow="4단계 / 제품 분리 및 회로 넣기"
        title="제품 커버를 분리하고 직접 만든 회로를 넣어 봅니다"
        desc="제품을 선택한 뒤 외피 커버를 분리하고, 내부에 들어갈 회로를 직접 연결해 보십시오. 완성한 회로와 부품을 하우징에 배치하고 전선을 이어 동작을 확인합니다."
      />
      <SubNav tabs={TABS} />
      <SafetyView />
    </>
  );
}

import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav, type Tab } from "../SubNav";
import SafetyView from "./SafetyView";

export const metadata: Metadata = { title: "안전 실습 | Volume. 1" };

const TABS: Tab[] = [
  { id: "object", label: "사물 고르기" },
  { id: "board", label: "작업판", need: "object" },
  { id: "mistakes", label: "점검 결과", need: "objectRan" },
];

export default function SafetyPage() {
  return (
    <>
      <PageHead
        eyebrow="4단계 / 안전 실습"
        title="만들 물건의 회로를 미리 켜 봅니다"
        desc="손전등, 도어락, 선풍기 같은 물건을 하나 고르면 그 회로가 작업판에 나옵니다. 켜 보면서 위험한 연결이 없는지 확인합니다."
      />
      <SubNav tabs={TABS} />
      <SafetyView />
    </>
  );
}

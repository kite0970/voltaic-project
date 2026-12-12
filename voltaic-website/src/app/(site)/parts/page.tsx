import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav, SubSection } from "../SubNav";
import PartsView from "./PartsView";
import { SymbolGuide } from "./SymbolGuide";

export const metadata: Metadata = { title: "부품 | Volume. 1" };

const TABS = [
  { id: "look", label: "살펴보기" },
  { id: "symbol", label: "전기 기호 읽는 법" },
];

export default function PartsPage() {
  return (
    <>
      <PageHead
        eyebrow="1단계 / 부품 학습"
        title="부품의 생김새와 역할, 전기 기호를 익힙니다"
        desc="전체 부품을 3D로 돌려 보며 생김새와 역할을 익히고, 회로도에서 쓰는 전기 기호를 함께 확인합니다. 연한 레몬 칸은 필수 부품 5종입니다."
      />
      <SubNav tabs={TABS} />
      <SubSection id="look" no={1} title="살펴보기" note="부품이 7초마다 자동으로 넘어갑니다. 아래 칸에서 직접 고르면 자동 넘김이 멈춥니다.">
        <PartsView />
      </SubSection>
      <SubSection id="symbol" no={2} title="전기 기호 읽는 법" note="회로도에서는 부품을 표준 전기 기호로 표기합니다. 실물과 기호를 나란히 익히고, 모두 확인했으면 퀴즈로 점검합니다.">
        <SymbolGuide />
      </SubSection>
    </>
  );
}

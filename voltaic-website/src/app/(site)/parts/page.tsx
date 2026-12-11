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
        title="부품의 생김새와 쓰임, 전기 기호를 알아봅니다"
        desc="필수 부품 5가지부터 3D로 돌려 보며 생김새를 익히고, 회로도에서 쓰는 전기 기호를 같이 봅니다."
      />
      <SubNav tabs={TABS} />
      <SubSection id="look" no={1} title="살펴보기" note="필수 5가지부터 저절로 넘어갑니다. 아래에서 직접 골라도 됩니다.">
        <PartsView />
      </SubSection>
      <SubSection id="symbol" no={2} title="전기 기호 읽는 법" note="회로도에서는 부품을 전기 기호로 그립니다. 실물과 기호를 나란히 익히고, 다 봤으면 퀴즈로 확인합니다.">
        <SymbolGuide />
      </SubSection>
    </>
  );
}

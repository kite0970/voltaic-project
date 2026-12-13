import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav, type Tab } from "../SubNav";
import CheckView from "./CheckView";

export const metadata: Metadata = { title: "실물 조립 완성 | Volume. 1" };

const TABS: Tab[] = [
  { id: "follow", label: "배선 정리와 덮개 결합", need: "inserted" },
  { id: "run", label: "동작 확인", need: "assembly" },
  { id: "cart", label: "장바구니", need: "allO" },
];

export default function CheckPage() {
  return (
    <>
      <PageHead
        eyebrow="5단계 / 실물 조립 완성"
        title="실물 조립을 완성하고 제품이 동작하는지 확인합니다"
        desc="배선을 정리하고 덮개를 닫아 나사를 다시 조인 뒤, PB1을 눌러 제품이 실제로 동작하는지 봅니다. 점검표를 모두 O로 채우면 필요한 부품을 장바구니에 담습니다."
      />
      <SubNav tabs={TABS} />
      <CheckView />
    </>
  );
}

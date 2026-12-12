import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav, type Tab } from "../SubNav";
import CheckView from "./CheckView";

export const metadata: Metadata = { title: "실물 조립 완성 | Volume. 1" };

const TABS: Tab[] = [
  { id: "follow", label: "배선 정리와 덮개 결합", need: "inserted" },
  { id: "final", label: "실물 배선 확인", need: "assembly" },
  { id: "ready", label: "전원 투입 전 최종 점검" },
  { id: "cart", label: "장바구니", need: "allO" },
];

export default function CheckPage() {
  return (
    <>
      <PageHead
        eyebrow="5단계 / 실물 조립 완성"
        title="하우징을 결합하고 전원 투입 전 최종 점검을 합니다"
        desc="4단계에서 넣은 회로를 바탕으로 배선을 정리하고 덮개를 닫아 나사를 조입니다. 점검표를 모두 O로 채우면 필요한 부품을 장바구니에 담습니다."
      />
      <SubNav tabs={TABS} />
      <CheckView />
    </>
  );
}

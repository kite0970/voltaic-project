import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav, type Tab } from "../SubNav";
import CheckView from "./CheckView";

export const metadata: Metadata = { title: "제작 준비 | Volume. 1" };

const TABS: Tab[] = [
  { id: "follow", label: "사물 열고 부품 넣기" },
  { id: "final", label: "마지막 확인", need: "assembly" },
  { id: "ready", label: "점검표" },
  { id: "cart", label: "장바구니", need: "allO" },
];

export default function CheckPage() {
  return (
    <>
      <PageHead
        eyebrow="5단계 / 제작 준비"
        title="실제로 만들기 전에 확인할 것"
        desc="고른 사물의 나사를 풀어 열고 내가 만든 회로 부품을 넣어 봅니다. 점검표를 모두 O로 채우면 필요한 부품을 장바구니에 담습니다."
      />
      <SubNav tabs={TABS} />
      <CheckView />
    </>
  );
}

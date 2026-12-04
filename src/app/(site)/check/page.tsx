import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav, type Tab } from "../SubNav";
import CheckView from "./CheckView";

export const metadata: Metadata = { title: "실물 제작 전 점검 | Volume. 1" };

const TABS: Tab[] = [
  { id: "follow", label: "예제 따라 끼우기" },
  { id: "final", label: "마지막 확인", need: "assembly" },
  { id: "ready", label: "점검표" },
  { id: "cart", label: "장바구니", need: "allO" },
];

export default function CheckPage() {
  return (
    <>
      <PageHead
        eyebrow="5단계 / 실물 제작 전 점검"
        title="실제로 만들기 전에 확인할 것"
        desc="3D 프린터로 뽑은 받침판에 부품을 끼우는 순서를 보고, 점검표를 모두 O로 채웁니다. 그다음 필요한 부품을 장바구니에 담습니다."
      />
      <SubNav tabs={TABS} />
      <CheckView />
    </>
  );
}

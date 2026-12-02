import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav } from "../SubNav";
import CheckView from "./CheckView";

export const metadata: Metadata = { title: "실물 제작 전 점검 · VOLTAIC" };

const TABS = [
  { id: "follow", label: "예제 따라 끼우기" },
  { id: "final", label: "마지막 확인" },
  { id: "ready", label: "점검표" },
  { id: "cart", label: "장바구니" },
];

export default function CheckPage() {
  return (
    <>
      <PageHead
        eyebrow="5단계 · 실물 제작 전 점검"
        title="받침판에 실제 부품을 끼우기 전에 마지막으로 확인해요"
        desc="뽑아 둔 PLA 받침판에 부품과 전선을 이을 때, 실제로는 어떻게 생겼고 어디에 어떻게 끼우는지 미리 봐요. 예제를 따라 하며 위험한 곳을 먼저 테스트하고, 점검표를 채우면 안심하고 만들 수 있어요."
      />
      <SubNav tabs={TABS} />
      <CheckView />
    </>
  );
}

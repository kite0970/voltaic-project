import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav } from "../SubNav";
import SafetyView from "./SafetyView";

export const metadata: Metadata = { title: "안전 실습 · VOLTAIC" };

const TABS = [
  { id: "object", label: "사물 고르기" },
  { id: "board", label: "작업판" },
  { id: "mistakes", label: "점검 결과" },
];

export default function SafetyPage() {
  return (
    <>
      <PageHead
        eyebrow="4단계 · 안전 실습"
        title="만들 사물의 회로를 켜 보며 안전하게 점검해요"
        desc="손전등·도어락·선풍기처럼 만들 사물을 고르면 그 회로가 작업판에 올라와요. 실물을 만들기 전에 어디가 위험한지 확인해요."
      />
      <SubNav tabs={TABS} />
      <SafetyView />
    </>
  );
}

import { PageRail, Section } from "../Frame";
import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import LearnView from "./LearnView";

export const metadata: Metadata = { title: "회로도 배우기 | Volume. 1" };

export default function LearnPage() {
  return (
    <>
      <PageHead
        eyebrow="3단계 / 회로도 배우기"
        title="회로도 읽는 법을 배웁니다"
        desc="현장에서는 부품을 기호로 그립니다. 회로도 위 스위치를 누르면 접점이 닫히고, 전선을 따라 노란 전류 점이 흐릅니다. 해 볼 일을 따라 하면 다음 회로도로 넘어갑니다."
      />
      <Section bus={1} rail={<PageRail />}>
        <LearnView />
      </Section>
    </>
  );
}

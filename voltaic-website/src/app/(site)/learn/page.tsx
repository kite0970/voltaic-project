import { Section } from "../Frame";
import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import LearnView from "./LearnView";

export const metadata: Metadata = { title: "도면 기호 읽기 | Volume. 1" };

export default function LearnPage() {
  return (
    <>
      <PageHead
        eyebrow="3단계 / 도면 기호 읽기"
        title="도면 기호를 읽고 전류 경로를 확인합니다"
        desc="실제 회로도는 부품을 표준 전기 기호로 표기합니다. 스위치를 닫아 전류가 흐르는 경로와 부하 상태를 확인하고, 오른쪽 확인 항목을 순서대로 진행하십시오."
      />
      <Section bus={1}>
        <LearnView />
      </Section>
    </>
  );
}

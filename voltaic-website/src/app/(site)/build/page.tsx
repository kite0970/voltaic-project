import type { Metadata } from "next";
import { Section } from "../Frame";
import { PageHead } from "../PageHead";
import BuildView from "./BuildView";

export const metadata: Metadata = { title: "회로 연결 | Volume. 1" };

export default function BuildPage() {
  return (
    <>
      <PageHead
        eyebrow="2단계 / 회로도 학습하기"
        title="부품을 전선으로 이어 닫힌 회로를 만듭니다"
        desc="1단계에서 익힌 부품을 작업판에 놓고 단자끼리 전선으로 이어, 전류가 +극에서 나와 한 바퀴 돌아 -극으로 돌아오게 하십시오. 회로가 닫히면 PB1을 눌러 부하가 켜지는지 확인합니다."
      />
      <Section bus={1} label="회로 연결 작업판">
        <BuildView />
      </Section>
    </>
  );
}

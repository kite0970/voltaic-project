import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav } from "../SubNav";
import ExamView from "./ExamView";

export const metadata: Metadata = { title: "전기기능사 | Volume. 1" };

export default function ExamPage() {
  return (
    <>
      <PageHead
        eyebrow="전기기능사 실기"
        title="실기 도면을 읽고 회로 구조를 이해합니다"
        desc="시험지 원본 도면에서 주회로와 제어회로, 주요 부품의 위치를 확인하고, 헷갈리는 소켓 핀 번호를 확인합니다."
      />
      <SubNav
        tabs={[
          { id: "drawings", label: "시퀀스 제어회로도" },
          { id: "wiring", label: "기구 내부 결선도" },
          { id: "pins", label: "소켓 핀 번호" },
        ]}
      />
      <ExamView />
    </>
  );
}

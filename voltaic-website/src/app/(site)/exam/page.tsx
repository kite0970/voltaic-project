import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { SubNav } from "../SubNav";
import ExamView from "./ExamView";

export const metadata: Metadata = { title: "전기기능사 | Volume. 1" };

export default function ExamPage() {
  return (
    <>
      <PageHead eyebrow="전기기능사 실기" title="실기 회로를 도면 위에서 돌려 봅니다" desc="회로를 직접 돌려 보고, 시험지 원본 도면과 나란히 읽고, 헷갈리는 소켓 핀 번호를 확인합니다." />
      <SubNav
        tabs={[
          { id: "run", label: "회로 돌려 보기" },
          { id: "drawings", label: "원본 도면" },
          { id: "pins", label: "소켓 핀 번호" },
        ]}
      />
      <ExamView />
    </>
  );
}

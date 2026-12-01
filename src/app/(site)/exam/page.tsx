import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import ExamView from "./ExamView";

export const metadata: Metadata = { title: "전기기능사 · VOLTAIC" };

export default function ExamPage() {
  return (
    <>
      <PageHead eyebrow="전기기능사 실기" title="실기 회로를 도면 위에서 돌려 봐요" desc="가상 시험판에서 MCCB를 올리고 PB1을 누르면, 회로도에서 전기가 흐르는 줄만 번개로 보여요. 누른 것과 붙은 것은 아래 동작 기록에 순서대로 남아요." />
      <ExamView />
    </>
  );
}

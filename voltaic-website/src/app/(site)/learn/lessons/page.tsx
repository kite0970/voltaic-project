import { PageRail, Section } from "../../Frame";
import type { Metadata } from "next";
import { PageHead } from "../../PageHead";
import LessonsView from "./LessonsView";

export const metadata: Metadata = { title: "기초 강의 | Volume. 1" };

export default function LessonsPage() {
  return (
    <>
      <PageHead eyebrow="3단계 회로도 배우기 / 더 배우기" title="기초 강의와 실무 도면" desc="기초 강의는 완성 도면과 함께 개념 세 가지, 해 볼 일, 확인 문제로 진행합니다. 실무 도면은 자격시험과 현장에서 자주 쓰는 회로를 도면 양식 그대로 보여 줍니다." />
      <Section bus={1} rail={<PageRail />}>
        <LessonsView />
      </Section>
    </>
  );
}

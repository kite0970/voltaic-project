import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import LessonsView from "./LessonsView";

export const metadata: Metadata = { title: "강의 · VOLTAIC" };

export default function LessonsPage() {
  return (
    <>
      <PageHead eyebrow="강의" title="도면을 보며 차근차근 배워요" desc="기초 강의는 완성 도면과 함께 개념 세 가지, 해 볼 일, 확인 문제로 진행해요. 실무 도면은 자격시험과 현장에서 자주 쓰는 회로를 도면 양식 그대로 보여 줘요." />
      <LessonsView />
    </>
  );
}

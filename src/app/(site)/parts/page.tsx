import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import PartsView from "./PartsView";

export const metadata: Metadata = { title: "부품 · VOLTAIC" };

export default function PartsPage() {
  return (
    <>
      <PageHead eyebrow="부품" title="부품의 생김새와 쓰임을 찾아봐요" desc="VR 실험실과 같은 3D 모델로 돌려 보며 생김새를 익혀요. 회로 만들기에서 바로 쓸 수 있는 부품에는 표시가 붙어 있어요." />
      <PartsView />
    </>
  );
}

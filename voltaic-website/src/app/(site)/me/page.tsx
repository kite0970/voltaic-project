import { PageRail, Section } from "../Frame";
import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import MeView from "./MeView";

export const metadata: Metadata = { title: "내 기록 | Volume. 1" };

export default function MePage() {
  return (
    <>
      <PageHead eyebrow="내 기록" title="지금까지 한 것" desc="다섯 단계마다 얼마나 했는지와, 살펴본 부품, 끝낸 회로도, 해 본 위험한 실수를 모아 보여 줍니다." />
      <Section bus={1} rail={<PageRail />}>
        <MeView />
      </Section>
    </>
  );
}

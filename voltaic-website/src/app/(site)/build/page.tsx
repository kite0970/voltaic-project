import type { Metadata } from "next";
import { PageRail, Section } from "../Frame";
import Simulator from "./Simulator";

export const metadata: Metadata = { title: "회로 연결 | Volume. 1" };

export default function BuildPage() {
  return (
    <Section bus={1} rail={<PageRail />} label="회로 연결 작업판">
      <Simulator />
    </Section>
  );
}

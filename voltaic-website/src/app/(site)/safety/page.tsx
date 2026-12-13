import type { Metadata } from "next";
import { SubNav } from "../SubNav";
import { SAFETY_STEPS } from "./steps";
import SafetyView from "./SafetyView";

export const metadata: Metadata = { title: "제품 분리 및 회로 넣기 | Volume. 1" };


export default function SafetyPage() {
  return (
    <>
      <SubNav tabs={SAFETY_STEPS} />
      <SafetyView />
    </>
  );
}

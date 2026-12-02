import type { Metadata } from "next";
import Simulator from "./Simulator";

export const metadata: Metadata = { title: "회로 만들기 · VOLTAIC" };

export default function BuildPage() {
  return <Simulator />;
}

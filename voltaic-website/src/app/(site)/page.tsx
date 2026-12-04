import type { Metadata } from "next";
import Home from "./Home";

export const metadata: Metadata = { title: "Volume. 1 처음 배우는 전기 회로" };

export default function HomePage() {
  return <Home />;
}

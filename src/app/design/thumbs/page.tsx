"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const ThumbCanvas = dynamic(() => import("./ThumbCanvas"), { ssr: false });

export default function ThumbsPage() {
  const [params, setParams] = useState<{ m: string; lit: boolean; yaw: number; tilt: number; margin: number } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setParams({ m: q.get("m") ?? "led", lit: q.get("lit") === "1", yaw: Number(q.get("yaw") ?? "0"), tilt: Number(q.get("tilt") ?? "0"), margin: Number(q.get("margin") ?? "1.32") });
  }, []);
  if (!params) return null;
  return (
    <div id="thumb" style={{ width: 256, height: 256, background: "transparent" }}>
      <ThumbCanvas model={params.m} lit={params.lit} yaw={params.yaw} tilt={params.tilt} margin={params.margin} />
    </div>
  );
}

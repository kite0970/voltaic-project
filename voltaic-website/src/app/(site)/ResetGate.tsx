"use client";

import { useEffect } from "react";
import { CIRCUIT_KEY, progress } from "./progress";

/** 주소에 ?reset 이 붙어 있으면 이 브라우저에 저장된 기록과 회로를 모두 지우고 처음 상태로 */
export function ResetGate() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("reset")) return;
    try {
      localStorage.removeItem(CIRCUIT_KEY);
    } catch {
      /* 저장소를 못 쓰면 넘어간다 */
    }
    progress.reset();
    url.searchParams.delete("reset");
    window.location.replace(url.pathname + url.search + url.hash);
  }, []);
  return null;
}

"use client";

import dynamic from "next/dynamic";

// 에디터는 localStorage 자동 저장과 포인터 좌표 계산을 쓰므로 브라우저에서만 렌더링한다
const Editor = dynamic(() => import("@/components/editor/Editor"), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center bg-slate-50 text-sm font-bold text-slate-400">⚡ VOLTAIC 불러오는 중…</div>
  ),
});

export default function Home() {
  return <Editor />;
}

"use client";

import dynamic from "next/dynamic";

const Standalone3DBuilder = dynamic(() => import("@/components/editor/Standalone3DBuilder"), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center bg-slate-950 text-sm font-bold text-slate-400">
      🧊 VOLTAIC 3D 회로 조립 환경 불러오는 중…
    </div>
  ),
});

export default function Circuit3DPage() {
  return <Standalone3DBuilder />;
}

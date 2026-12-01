"use client";

import dynamic from "next/dynamic";

const ModelPreviewGallery = dynamic(() => import("@/components/preview/ModelPreviewGallery"), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center bg-slate-950 text-sm font-bold text-slate-400">
      3D 부품 미리보기 불러오는 중…
    </div>
  ),
});

export default function PreviewPage() {
  return <ModelPreviewGallery />;
}

"use client";

import { useState } from "react";
import { buildEmbedUrl } from "@/lib/embed/bridge";
import { useEditor } from "@/store/editor";

export function EmbedModal({ onClose }: { onClose(): void }) {
  const doc = useEditor((s) => s.doc);
  const [readonly, setReadonly] = useState(false);
  const [copied, setCopied] = useState<"url" | "iframe" | "sdk" | null>(null);

  const embedUrl = buildEmbedUrl(doc, { embed: true, readonly });
  const standaloneUrl = buildEmbedUrl(doc, { embed: false, readonly });

  const iframeCode = `<iframe
  src="${embedUrl}"
  width="100%"
  height="640"
  style="border: 1px solid #cbd5e1; border-radius: 16px;"
  allow="fullscreen"
></iframe>`;

  const sdkCode = `// 1. 부모 웹사이트에서 3D 회로 상태 변경 이벤트 수신
window.addEventListener("message", (event) => {
  if (event.data?.type === "voltaic:circuit-change") {
    console.log("현재 회로 문서:", event.data.doc);
    console.log("시뮬레이션 결과:", event.data.result);
    console.log("BOM 부품표:", event.data.bom);
  }
});

// 2. 부모 웹사이트에서 iframe 내부 3D 회로 제어 명령 전송
const iframe = document.querySelector("iframe");
iframe.contentWindow.postMessage({
  type: "voltaic:add-component",
  componentType: "led"
}, "*");`;

  const copyText = async (kind: "url" | "iframe" | "sdk", text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      useEditor.getState().toast("클립보드 복사에 실패했어요");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">🔗 외부 웹사이트 연동 · 3D 회로 임베드</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              다른 웹사이트에 3D 회로 조립 페이지를 삽입(`iframe`)하거나 `postMessage` API로 양방향 제어할 수 있습니다.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-700">
            <input
              type="checkbox"
              checked={readonly}
              onChange={(e) => setReadonly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-900"
            />
            읽기 전용 모드 (`?readonly=1` — 스위치 조작·3D 회전만 허용하고 부품 추가/삭제 잠금)
          </label>
          <a
            href={standaloneUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-900"
          >
            새 탭에서 `/3d` 열기 ↗
          </a>
        </div>

        {/* 1. 직링크 URL */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">1. 3D 회로 조립 페이지 직접 연결 URL (`/3d`)</span>
            <button
              onClick={() => copyText("url", embedUrl)}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
            >
              {copied === "url" ? "✅ 복사됨" : "URL 복사"}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-sky-300">{embedUrl}</pre>
        </div>

        {/* 2. Iframe 스니펫 */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">2. 외부 웹사이트 HTML `&lt;iframe&gt;` 삽입 코드</span>
            <button
              onClick={() => copyText("iframe", iframeCode)}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
            >
              {copied === "iframe" ? "✅ 복사됨" : "코드 복사"}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-emerald-300">
            {iframeCode}
          </pre>
        </div>

        {/* 3. postMessage 양방향 연동 SDK */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">
              3. 외부 웹사이트 ↔ VOLTAIC 양방향 `postMessage` 연동 예시
            </span>
            <button
              onClick={() => copyText("sdk", sdkCode)}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
            >
              {copied === "sdk" ? "✅ 복사됨" : "예시 복사"}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-amber-200">{sdkCode}</pre>
        </div>
      </div>
    </div>
  );
}

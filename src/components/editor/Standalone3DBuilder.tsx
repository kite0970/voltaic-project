"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buildBom } from "@/lib/bom";
import { CATALOG } from "@/lib/circuit/catalog";
import { simulate } from "@/lib/circuit/simulate";
import type { ComponentType } from "@/lib/circuit/types";
import { decodeCircuit, encodeCircuit } from "@/lib/community";
import { attachVoltaicBridge, postToHost } from "@/lib/embed/bridge";
import { routeWires, wireTones } from "@/lib/editor/wiring";
import { INDUSTRIAL_PARTS } from "@/lib/levels";
import { TEMPLATES } from "@/lib/templates";
import { emptyDoc, useEditor } from "@/store/editor";
import { CircuitCanvas } from "./CircuitCanvas";
import { CircuitCanvas3D } from "./CircuitCanvas3D";
import { DiagnosticsBar } from "./DiagnosticsBar";
import { EmbedModal } from "./EmbedModal";
import { Inspector } from "./Inspector";

const MAKER_PARTS = (Object.keys(CATALOG) as ComponentType[]).filter(
  (t) => !(INDUSTRIAL_PARTS as readonly string[]).includes(t),
);

export default function Standalone3DBuilder() {
  const doc = useEditor((s) => s.doc);
  const view = useEditor((s) => s.view);
  const probe = useEditor((s) => s.probe);
  const toasts = useEditor((s) => s.toasts);
  const [embedMode, setEmbedMode] = useState(false);
  const [readonly, setReadonly] = useState(false);
  const [showIndustrial, setShowIndustrial] = useState(false);
  const [showEmbedModal, setShowEmbedModal] = useState(false);

  const result = useMemo(() => simulate(doc), [doc]);
  const resultRef = useRef(result);
  resultRef.current = result;

  const layoutKey = JSON.stringify([doc.components.map((c) => [c.id, c.type, c.x, c.y, c.rot]), doc.wires]);
  const routed = useMemo(() => routeWires(doc), [layoutKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const tones = useMemo(() => wireTones(doc.components, doc.wires), [layoutKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // 초기 진입 시 3D 뷰 활성화 + URL 쿼리(?c=..., ?embed=1, ?readonly=1) 파싱 + 외부 웹사이트 postMessage 브릿지 연결
  useEffect(() => {
    const store = useEditor.getState();
    store.setView("3d");

    const params = new URLSearchParams(window.location.search);
    if (params.get("embed") === "1") setEmbedMode(true);
    if (params.get("readonly") === "1") setReadonly(true);

    const code = params.get("c") || window.location.hash.replace(/^#c=/, "");
    if (code) {
      const shared = decodeCircuit(code);
      if (shared) store.loadDoc(shared);
    } else if (store.doc.components.length === 0) {
      // 빈 화면이면 기본 예제(손전등 또는 LED 회로)를 불러와 즉시 3D로 볼 수 있게 한다
      const firstTemplate = TEMPLATES[0];
      if (firstTemplate) store.loadDoc(firstTemplate.build());
    }

    const targetOrigin = params.get("origin") || "*";
    return attachVoltaicBridge(() => resultRef.current, { targetOrigin });
  }, []);

  // 회로 또는 시뮬레이션 결과가 바뀔 때마다 부모 웹사이트(iframe host)로 실시간 전송
  useEffect(() => {
    postToHost({
      type: "voltaic:circuit-change",
      doc,
      code: encodeCircuit(doc),
      result,
      bom: buildBom(doc, result),
    });
  }, [doc, result]);

  // 퓨즈 용단 및 릴레이 자기유지 상태 반영
  useEffect(() => {
    const { setProps } = useEditor.getState();
    for (const id of result.newlyBlownFuses) {
      const c = useEditor.getState().doc.components.find((x) => x.id === id);
      setProps(id, c?.type === "fuse" ? { blown: true } : { tripped: true }, false);
    }
    for (const { id, energized } of result.relayChanges) setProps(id, { energized }, false);
  }, [result.newlyBlownFuses, result.relayChanges]);

  const partList = showIndustrial ? (Object.keys(CATALOG) as ComponentType[]) : MAKER_PARTS;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 font-sans text-slate-100">
      {/* 상단 바 */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900 px-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-black tracking-tight text-white">⚡ VOLTAIC 3D</span>
          <div className="flex rounded-xl border border-slate-700 bg-slate-800 p-0.5">
            {(
              [
                ["3d", "🧊 3D 회로 조립"],
                ["build", "🔌 2D 회로판"],
                ["schematic", "📐 2D 회로도 (IEC)"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => useEditor.getState().setView(id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  view === id ? "bg-sky-500 text-slate-950 shadow" : "text-slate-300 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!readonly && (
            <>
              <select
                aria-label="예제 회로 불러오기"
                defaultValue=""
                onChange={(e) => {
                  const t = TEMPLATES.find((x) => x.id === e.target.value);
                  if (t) useEditor.getState().loadDoc(t.build());
                  e.target.value = "";
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200"
              >
                <option value="" disabled>
                  예제 회로 불러오기…
                </option>
                {TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.emoji} {t.title}
                  </option>
                ))}
              </select>
              <button
                onClick={() => useEditor.getState().loadDoc(emptyDoc())}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-slate-700"
              >
                비우기
              </button>
            </>
          )}
          {!embedMode && (
            <>
              <a
                href="/test-3d"
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-slate-700"
              >
                🧪 통합 테스트 벤치
              </a>
              <button
                onClick={() => setShowEmbedModal(true)}
                className="rounded-xl bg-sky-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 shadow transition hover:bg-sky-400"
              >
                🔗 외부 웹사이트 연동
              </button>
            </>
          )}
        </div>
      </header>

      {/* 본문 영역: 좌측 3D 부품 팔레트 + 중앙 3D/2D 캔버스 + 우측 인스펙터 */}
      <div className="relative flex min-h-0 flex-1">
        {!readonly && (
          <aside className="flex w-60 shrink-0 flex-col border-r border-slate-800 bg-slate-900/95">
            <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
              <span className="text-xs font-extrabold text-slate-200">📦 3D 부품 추가</span>
              <button
                onClick={() => setShowIndustrial((v) => !v)}
                className="rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-bold text-sky-300 hover:bg-slate-700"
              >
                {showIndustrial ? "기본 부품만" : "+ 산업용 전체"}
              </button>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-1.5 overflow-y-auto p-2.5">
              {partList.map((type) => (
                <button
                  key={type}
                  onClick={() => useEditor.getState().addComponent(type)}
                  className="flex flex-col items-start rounded-xl border border-slate-800 bg-slate-800/60 p-2.5 text-left transition hover:border-sky-500/60 hover:bg-slate-800"
                >
                  <span className="text-[10px] font-black text-sky-400">{CATALOG[type].prefix}</span>
                  <span className="mt-0.5 text-xs font-bold text-slate-100">{CATALOG[type].label}</span>
                </button>
              ))}
            </div>
          </aside>
        )}

        <main className="relative min-w-0 flex-1 bg-slate-950">
          {view === "3d" ? (
            <CircuitCanvas3D
              routed={routed}
              tones={tones}
              result={result}
              probe={probe}
              onProbe={useEditor.getState().probeAt}
              readonly={readonly}
            />
          ) : (
            <CircuitCanvas
              routed={routed}
              tones={tones}
              result={result}
              coachTerminals={[]}
              playful={false}
              probe={probe}
              onProbe={useEditor.getState().probeAt}
            />
          )}
          {!readonly && <Inspector result={result} />}

          {toasts.length > 0 && (
            <div className="pointer-events-none absolute left-1/2 top-14 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
              {toasts.map((t) => (
                <div key={t.id} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xl">
                  {t.text}
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      <DiagnosticsBar result={result} friendly={false} />
      {showEmbedModal && <EmbedModal onClose={() => setShowEmbedModal(false)} />}
    </div>
  );
}

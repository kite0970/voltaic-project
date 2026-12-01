"use client";

import { useRef, useState } from "react";
import { bomCsv, bomTotal, buildBom } from "@/lib/bom";
import type { SimulationResult } from "@/lib/circuit/simulate";
import { isCircuitDoc } from "@/lib/community";
import { levelSpec } from "@/lib/levels";
import { TEMPLATES } from "@/lib/templates";
import { type View, emptyDoc, useEditor } from "@/store/editor";
import { useProfile } from "@/store/profile";
import { useSession } from "@/store/session";
import { ProfileButton } from "../levels/ProfileButton";
import { downloadCsv } from "../pro/BomPanel";
import { EmbedModal } from "./EmbedModal";

const VIEWS: { id: View; label: string }[] = [
  { id: "build", label: "회로 만들기" },
  { id: "3d", label: "🧊 3D 회로 조립" },
  { id: "schematic", label: "실무형 2D 회로도 (IEC)" },
];

export function Toolbar({ result }: { result: SimulationResult }) {
  const level = useProfile((s) => s.level)!;
  const spec = levelSpec(level);
  const inLesson = useSession((s) => !!s.session);
  const view = useEditor((s) => s.view);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const hasParts = useEditor((s) => s.doc.components.length > 0);
  const { setView, undo, redo, loadDoc, toast } = useEditor.getState();
  const [menu, setMenu] = useState<"examples" | "export" | null>(null);
  const [embedOpen, setEmbedOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const exportSvg = () => {
    const wasView = useEditor.getState().view;
    setView("schematic");
    // 회로도 모드로 다시 그려진 뒤 캡처
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const svg = document.getElementById("voltaic-canvas");
        if (svg) download("voltaic-schematic.svg", new XMLSerializer().serializeToString(svg), "image/svg+xml");
        setView(wasView);
      }),
    );
  };

  const exportJson = () => {
    download("voltaic-circuit.json", JSON.stringify(useEditor.getState().doc, null, 2), "application/json");
  };

  const importJson = async (file: File) => {
    try {
      const doc: unknown = JSON.parse(await file.text());
      if (!isCircuitDoc(doc)) throw new Error();
      loadDoc(doc);
    } catch {
      toast("VOLTAIC 회로 파일이 아니에요");
    }
  };

  return (
    <header className="relative z-40 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8 shadow-sm">
      {spec.playful ? (
        <div className="flex items-center gap-3">
          <span className="text-sm font-black text-[#0F172A]">{inLesson ? "🧪 따라 만들기 놀이터" : "🎨 자유롭게 만들기"}</span>
          <div className="flex space-x-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
            {(
              [
                { id: "build", label: "2D 회로판" },
                { id: "3d", label: "🧊 3D 조립" },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  view === v.id ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex space-x-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              onClick={() => setView(v.id)}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                view === v.id ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        {(level === "maker" || level === "engineer" || level === "pro") && <ProbeToggle />}
        {(level === "maker" || level === "engineer") && <GuideLinesToggle />}
        {!spec.playful && <div className="mx-1 h-6 w-px bg-slate-200" />}
        <IconButton label="되돌리기" shortcut="⌘Z" disabled={!canUndo} onClick={undo}>
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </IconButton>
        <IconButton label="다시하기" shortcut="⇧⌘Z" disabled={!canRedo} onClick={redo}>
          <path d="m15 14 5-5-5-5" />
          <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
        </IconButton>

        {!spec.playful && level !== "pro" && (
          <div className="relative ml-2">
            <button onClick={() => setMenu(menu === "examples" ? null : "examples")} className={secondaryBtn}>
              예제로 시작 ▾
            </button>
            {menu === "examples" && (
              <Menu onClose={() => setMenu(null)}>
                {TEMPLATES.map((t) => (
                  <MenuItem
                    key={t.id}
                    onClick={() => {
                      loadDoc(t.build());
                      setMenu(null);
                    }}
                  >
                    <span className="text-base">{t.emoji}</span>
                    <span>
                      <b className="block text-xs text-[#0F172A]">{t.title}</b>
                      <span className="text-[11px] text-slate-500">{t.description}</span>
                    </span>
                  </MenuItem>
                ))}
                {hasParts && (
                  <MenuItem
                    onClick={() => {
                      loadDoc(emptyDoc());
                      setMenu(null);
                    }}
                  >
                    <span className="text-base">🧹</span>
                    <b className="text-xs text-slate-600">빈 회로판으로</b>
                  </MenuItem>
                )}
              </Menu>
            )}
          </div>
        )}

        {level === "pro" && hasParts && (
          <button onClick={() => loadDoc(emptyDoc())} className={`${secondaryBtn} ml-2`}>
            새 회로
          </button>
        )}

        {!spec.playful && (
          <div className="relative">
            <button onClick={() => setMenu(menu === "export" ? null : "export")} className={primaryBtn}>
              내보내기 ▾
            </button>
            {menu === "export" && (
              <Menu onClose={() => setMenu(null)}>
                <MenuItem onClick={() => (exportSvg(), setMenu(null))}>
                  <span className="text-base">📐</span>
                  <b className="text-xs text-[#0F172A]">2D 회로도 (.SVG)</b>
                </MenuItem>
                <MenuItem onClick={() => (exportJson(), setMenu(null))}>
                  <span className="text-base">💾</span>
                  <b className="text-xs text-[#0F172A]">회로 파일 저장 (.json)</b>
                </MenuItem>
                {(level === "pro" || level === "engineer") && (
                  <MenuItem onClick={() => (printDrawing(result), setMenu(null))}>
                    <span className="text-base">🖨</span>
                    <b className="text-xs text-[#0F172A]">도면 + BOM PDF (인쇄)</b>
                  </MenuItem>
                )}
                {level === "pro" && (
                  <MenuItem onClick={() => (downloadCsv(bomCsv(buildBom(useEditor.getState().doc, result))), setMenu(null))}>
                    <span className="text-base">🧾</span>
                    <b className="text-xs text-[#0F172A]">BOM 부품 목록 (.csv)</b>
                  </MenuItem>
                )}
                <MenuItem onClick={() => (fileInput.current?.click(), setMenu(null))}>
                  <span className="text-base">📂</span>
                  <b className="text-xs text-[#0F172A]">회로 파일 열기</b>
                </MenuItem>
              </Menu>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) importJson(file);
                e.target.value = "";
              }}
            />
          </div>
        )}
        <button onClick={() => setEmbedOpen(true)} className={secondaryBtn} title="외부 웹사이트 임베드(iframe) 및 postMessage 연동">
          🔗 외부 연동
        </button>
        <ProfileButton />
      </div>
      {embedOpen && <EmbedModal onClose={() => setEmbedOpen(false)} />}
    </header>
  );
}

const secondaryBtn =
  "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-slate-400";
const primaryBtn = "rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0F172A]";

function IconButton({
  label,
  shortcut,
  disabled,
  onClick,
  children,
}: {
  label: string;
  shortcut: string;
  disabled: boolean;
  onClick(): void;
  children: React.ReactNode;
}) {
  return (
    <button
      title={`${label} (${shortcut})`}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700 transition hover:border-slate-400 disabled:opacity-35"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {children}
      </svg>
      {label}
    </button>
  );
}

/** 테스터기: 두 단자에 리드를 대어 전압을 잰다 */
function ProbeToggle() {
  const on = useEditor((s) => !!s.probe);
  const toggle = useEditor((s) => s.toggleProbe);
  return (
    <button
      onClick={() => toggle()}
      aria-pressed={on}
      title="테스터기: 빨간 리드 → 검은 리드 순서로 단자를 눌러 전압·저항·통전을 재요"
      className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
        on ? "border-red-300 bg-red-50 text-red-700" : "border-slate-200 text-slate-700 hover:border-slate-400"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="5" y="2" width="14" height="14" rx="2" />
        <rect x="8" y="5" width="8" height="4" rx="1" />
        <path d="M9 16 6 22M15 16l3 6" strokeLinecap="round" />
      </svg>
      테스터기
    </button>
  );
}

function GuideLinesToggle() {
  const on = useEditor((s) => s.guideLines);
  const toggle = useEditor((s) => s.toggleGuideLines);
  return (
    <button
      onClick={toggle}
      role="switch"
      aria-checked={on}
      title="회색 점선으로 연결·사용법·삭제 방법을 보여줘요"
      className="flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700 transition hover:border-slate-400"
    >
      <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden>
        <path d="M1 8 H9 V2 H17" stroke="#94a3b8" strokeWidth="2" strokeDasharray="3 2" fill="none" />
      </svg>
      가이드 선
      <span className={`relative h-4 w-7 rounded-full transition ${on ? "bg-[#1E3A8A]" : "bg-slate-300"}`}>
        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${on ? "left-3.5" : "left-0.5"}`} />
      </span>
    </button>
  );
}

function Menu({ onClose, children }: { onClose(): void; children: React.ReactNode }) {
  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div className="absolute right-0 top-full z-40 mt-2 flex w-72 flex-col gap-0.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl">
        {children}
      </div>
    </>
  );
}

function MenuItem({ onClick, children }: { onClick(): void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="flex items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-slate-50">
      {children}
    </button>
  );
}

/** 도면(회로도 양식)과 BOM 표를 새 창에 그려 브라우저 인쇄로 PDF 저장 */
function printDrawing(result: SimulationResult) {
  const { view, setView, doc } = useEditor.getState();
  setView("schematic");
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const svg = document.getElementById("voltaic-canvas");
      const rows = buildBom(doc, result);
      const win = window.open("", "_blank");
      if (svg && win) {
        const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
        win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>VOLTAIC 도면</title>
<style>@page{size:A4 landscape;margin:10mm}body{font-family:Pretendard,'Noto Sans KR',sans-serif;color:#0f172a}
svg{width:100%;height:auto;page-break-after:always}table{border-collapse:collapse;width:100%;font-size:11px}
th,td{border:1px solid #94a3b8;padding:4px 6px;text-align:left}th{background:#f1f5f9}td.n{text-align:right}</style></head><body>
${new XMLSerializer().serializeToString(svg)}
<h3>BOM · 부품 목록</h3><table><tr><th>품목</th><th>규격</th><th>수량</th><th>부품 번호</th><th>참고 단가(원)</th><th>금액(원)</th><th>비고</th></tr>
${rows.map((r) => `<tr><td>${esc(r.item)}</td><td>${esc(r.spec)}</td><td class="n">${r.qty}</td><td>${esc(r.refs.join(", "))}</td><td class="n">${r.unitPrice.toLocaleString("ko-KR")}</td><td class="n">${(r.unitPrice * r.qty).toLocaleString("ko-KR")}</td><td>${esc(r.note ?? "")}</td></tr>`).join("")}
<tr><th colspan="5">합계 (참고 단가는 국내 소매 기준 추정치)</th><th class="n">${bomTotal(rows).toLocaleString("ko-KR")}</th><th></th></tr></table>
<script>window.onload=()=>window.print()</script></body></html>`);
        win.document.close();
      }
      setView(view);
    }),
  );
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

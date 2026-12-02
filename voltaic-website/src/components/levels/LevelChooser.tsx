"use client";

import { createPortal } from "react-dom";
import { lessonKey, lessonsOf } from "@/lib/lessons";
import { LEVELS, type LevelId, type LevelSpec } from "@/lib/levels";
import { emptyDoc, useEditor } from "@/store/editor";
import { useProfile } from "@/store/profile";
import { useSession } from "@/store/session";
import { Logo } from "../editor/Sidebar";

/** 처음 화면이자 ‘수준 바꾸기’ 팝업. 고르면 수준에 맞는 화면으로 바로 시작한다 */
export function LevelChooser({ onClose }: { onClose?(): void }) {
  const current = useProfile((s) => s.level);

  const choose = (id: LevelId) => {
    chooseLevel(id);
    onClose?.();
  };

  const body = (
    <div className="w-full max-w-5xl">
      <div className="mb-8 flex flex-col items-center text-center">
        <Logo />
        <h2 className="mt-6 text-3xl font-black tracking-tight text-[#0F172A]">나는 어느 쪽에 가까운가요?</h2>
        <p className="mt-2 text-sm text-slate-500">고른 수준에 맞춰 화면과 도움말이 바뀌어요. 나중에 프로필에서 언제든 바꿀 수 있어요.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {LEVELS.map((l) => (
          <LevelCard key={l.id} level={l} selected={current === l.id} onClick={() => choose(l.id)} />
        ))}
      </div>
    </div>
  );

  if (!onClose) {
    return <div className="flex min-h-screen w-screen items-center justify-center overflow-y-auto bg-slate-50 p-8">{body}</div>;
  }
  // 툴바 안에서 열려도 회로판 위에 뜨도록 body에 그린다
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-8 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="relative rounded-3xl bg-slate-50 p-8 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute right-6 top-6 text-sm font-bold text-slate-400 hover:text-slate-700"
          aria-label="닫기"
        >
          ✕
        </button>
        {body}
      </div>
    </div>,
    document.body,
  );
}

function LevelCard({ level: l, selected, onClick }: { level: LevelSpec; selected: boolean; onClick(): void }) {
  return (
    <button
      onClick={onClick}
      className={`group flex flex-col rounded-2xl border-2 p-5 text-left transition hover:-translate-y-0.5 hover:shadow-xl ${
        selected
          ? "border-[#1E3A8A] bg-white shadow-lg"
          : l.playful
            ? "border-amber-200 bg-white hover:border-amber-400"
            : "border-slate-200 bg-white hover:border-[#1E3A8A]"
      }`}
    >
      <div className="flex items-center justify-between">
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-black ${l.playful ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}
        >
          {l.tier}
        </span>
        {selected && <span className="text-[11px] font-bold text-[#1E3A8A]">지금 수준</span>}
      </div>
      <div className="mt-3 flex items-center gap-2">
        {l.badge && <span className="text-3xl">{l.badge}</span>}
        <span className="text-xl font-black text-[#0F172A]">{l.name}</span>
      </div>
      <p className={`mt-2 text-sm font-semibold leading-relaxed ${l.playful ? "text-slate-700" : "text-slate-600"}`}>“{l.who}”</p>
      <p className="mt-3 flex-1 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">→ {l.gets}</p>
      <span
        className={`mt-4 rounded-xl py-2.5 text-center text-xs font-black transition ${
          l.playful ? "bg-amber-400 text-[#0F172A] group-hover:bg-amber-300" : "bg-[#0F172A] text-white group-hover:bg-[#1E3A8A]"
        }`}
      >
        {l.playful ? "이걸로 시작! →" : "시작하기 →"}
      </span>
    </button>
  );
}

/** 수준을 바꾸고, 수업형이면 아직 안 끝낸 첫 수업을 바로 시작한다 */
export function chooseLevel(id: LevelId) {
  const profile = useProfile.getState();
  const session = useSession.getState();
  profile.setLevel(id);
  session.end();
  // 수준마다 시작 화면이 다르므로 빈 회로판에서 시작한다 (되돌리기로 이전 회로를 되살릴 수 있다)
  if (useEditor.getState().doc.components.length > 0) useEditor.getState().loadDoc(emptyDoc());
  if (id === "sprout" || id === "kid") {
    const lessons = lessonsOf(id);
    const next = lessons.find((l) => !profile.cleared[lessonKey(l)]) ?? lessons[0];
    session.startLesson(next.id, id === "sprout");
  }
}

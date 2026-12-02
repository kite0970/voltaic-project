"use client";

import { useEffect, useState } from "react";
import { CATALOG } from "@/lib/circuit/catalog";
import type { FollowState } from "@/lib/follow";
import { SINGLE_MISSION_ORDER, missionById } from "@/lib/missions";
import { emptyDoc, useEditor } from "@/store/editor";
import { useProgress } from "@/store/progress";
import { PROJECTS } from "@/lib/projects";
import { useSession } from "@/store/session";
import { useDrawingViewer } from "./DrawingSheet";
import { PromotionCard } from "./Progression";
import { Mascot } from "./Mascot";

/** 막히면 이 시간 뒤에 회색 점선 힌트가 나온다 */
export const HINT_AFTER_SECONDS = 25;

/** 견습 메이커: 미션을 하나씩. 시간이 지나면 정답 연결을 회색 점선으로 보여준다 */
export function SingleMission({ hintOn, hint, onHint }: { hintOn: boolean; hint: FollowState | null; onHint(): void }) {
  const { single, completed } = useProgress();
  // 다음 미션은 빈 회로판에서 (되돌리기로 이전 회로를 되살릴 수 있다)
  const nextSingle = () => {
    useProgress.getState().nextSingle();
    if (useEditor.getState().doc.components.length > 0) useEditor.getState().loadDoc(emptyDoc());
  };
  const mission = missionById(single);
  const solved = SINGLE_MISSION_ORDER.filter((id) => completed[id]).length;
  if (!mission) return null;
  const done = !!completed[mission.id];

  const allSolved = solved === SINGLE_MISSION_ORDER.length;
  return (
    <div className="flex flex-col gap-3">
      <PromotionCard compact />
      {allSolved && <Taste />}
      <div className="flex items-center justify-between rounded-2xl bg-[#0F172A] px-4 py-3 text-white">
        <span className="text-[11px] font-bold text-slate-400">혼자 풀기</span>
        <span className="text-sm font-black">
          {solved} <span className="text-slate-400">/ {SINGLE_MISSION_ORDER.length} 해결</span>
        </span>
      </div>

      <div className={`rounded-3xl border-2 p-4 ${done ? "border-emerald-300 bg-emerald-50" : "border-[#1E3A8A] bg-white shadow-md"}`}>
        <p className="text-[11px] font-black text-[#1E3A8A]">🔰 오늘의 미션</p>
        <h3 className="mt-1 text-lg font-black text-[#0F172A]">{mission.title}</h3>
        <p className="mt-1.5 text-sm font-semibold leading-relaxed text-slate-700">{mission.goal}</p>

        {done ? (
          <div className="pop-in mt-4 flex flex-col gap-2">
            <p className="flex items-center gap-2 text-sm font-black text-emerald-700">
              <Mascot size={36} mood="wow" /> 해냈어요!
            </p>
            <button onClick={nextSingle} className="rounded-2xl bg-amber-400 py-3 text-sm font-black text-[#0F172A] hover:bg-amber-300">
              다음 미션 →
            </button>
          </div>
        ) : hintOn ? (
          <div className="mt-4 flex flex-col gap-2">
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold leading-relaxed text-amber-900">💡 {mission.hint}</p>
            {hint && !hint.complete && (
              <div className="rounded-xl border border-dashed border-slate-300 px-3 py-2">
                <p className="text-[11px] font-black text-slate-500">
                  다음 할 일 ({hint.done + 1}/{hint.total})
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#0F172A]">{hint.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  {hint.step?.kind === "place" ? "아래 버튼을 누르면 정답 자리에 놓여요." : `${hint.body} 회로판의 회색 점선을 따라가요.`}
                </p>
                {hint.step?.kind === "place" && (
                  <button
                    onClick={() => hint.step?.kind === "place" && useEditor.getState().placeExact(hint.step.component)}
                    className="mt-2 w-full rounded-lg bg-[#1E3A8A] py-1.5 text-[11px] font-bold text-white hover:bg-[#0F172A]"
                  >
                    {CATALOG[hint.step.component.type].label} 놓기
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <HintTimer key={mission.id} onHint={onHint} />
        )}

        {!done && (
          <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
            <button
              onClick={() => useSession.getState().startFollow(mission.title, mission.solution())}
              className="flex-1 rounded-xl border border-slate-200 py-2 text-[11px] font-bold text-slate-600 hover:border-slate-400"
            >
              👣 그림 보고 따라 하기
            </button>
            <button
              onClick={nextSingle}
              className="flex-1 rounded-xl border border-slate-200 py-2 text-[11px] font-bold text-slate-600 hover:border-slate-400"
            >
              🔄 다른 문제
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function HintTimer({ onHint }: { onHint(): void }) {
  const [left, setLeft] = useState(HINT_AFTER_SECONDS);
  useEffect(() => {
    if (left <= 0) {
      onHint();
      return;
    }
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left, onHint]);

  return (
    <div className="mt-4">
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-500">
        <span>먼저 혼자 해 보세요! {left}초 뒤 힌트가 나와요</span>
        <button onClick={onHint} className="text-[#1E3A8A] underline underline-offset-2">
          지금 보기
        </button>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-amber-400 transition-all duration-1000"
          style={{ width: `${(1 - left / HINT_AFTER_SECONDS) * 100}%` }}
        />
      </div>
    </div>
  );
}

/** 미션을 다 풀면 다음 수준(메이커)의 실무 과제를 미리 보여준다 */
function Taste() {
  const project = PROJECTS[0];
  return (
    <div className="rounded-2xl border-2 border-dashed border-[#1E3A8A]/40 bg-white p-3">
      <p className="text-[11px] font-black text-[#1E3A8A]">🔭 다음 단계 맛보기 · 메이커 실무 과제</p>
      <p className="mt-1 text-xs font-extrabold text-[#0F172A]">{project.title}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{project.brief}</p>
      <button
        onClick={() => useDrawingViewer.getState().show({ doc: project.drawing(), no: "P-001", title: project.title, openable: false })}
        className="mt-2 w-full rounded-lg bg-[#1E3A8A] py-1.5 text-[11px] font-bold text-white hover:bg-[#0F172A]"
      >
        📐 도면 보기
      </button>
    </div>
  );
}

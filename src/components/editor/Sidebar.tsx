"use client";

import { useState } from "react";
import { CATALOG, type PartSpec } from "@/lib/circuit/catalog";
import type { AnyComponent, ComponentType } from "@/lib/circuit/types";
import { FOOTPRINTS, GRID } from "@/lib/editor/geometry";
import type { SimulationResult } from "@/lib/circuit/simulate";
import type { FollowState } from "@/lib/follow";
import { levelSpec } from "@/lib/levels";
import { useEditor } from "@/store/editor";
import { useProfile } from "@/store/profile";
import { CommunityPanel } from "../community/CommunityPanel";
import { BuildPanel } from "../levels/BuildPanel";
import { DrawingsPanel } from "../levels/DrawingsPanel";
import { LessonMap } from "../levels/LessonMap";
import { FaultPanel } from "../levels/FaultPanel";
import { PracticePanel, PromotionCard } from "../levels/Progression";
import { ProjectsPanel } from "../levels/ProjectsPanel";
import { SingleMission } from "../levels/SingleMission";
import { BomPanel } from "../pro/BomPanel";
import { ProPalette } from "../pro/ProPalette";
import { PART_DRAG_TYPE } from "./CircuitCanvas";
import { PartGraphic } from "./PartGraphic";

const GROUPS: { id: PartSpec<ComponentType>["group"]; label: string }[] = [
  { id: "power", label: "전원" },
  { id: "input", label: "입력 · 센서" },
  { id: "control", label: "제어 · 보호" },
  { id: "output", label: "출력 · 구동" },
  { id: "measure", label: "측정" },
];

type Tab = "learn" | "review" | "build" | "single" | "parts" | "projects" | "drawings" | "plaza" | "bom" | "practice" | "challenge";

interface SidebarProps {
  recommended: ComponentType[];
  result: SimulationResult;
  /** 부품 상자 클릭. true를 돌려주면 따라 만들기가 처리한 것 */
  onPick(type: ComponentType): boolean;
  /** 부품 상자에 보여줄 부품 (없으면 전부) */
  allowed?: ComponentType[];
  hintOn: boolean;
  /** 견습 메이커 힌트: 정답까지 남은 단계 */
  hint: FollowState | null;
  onHint(): void;
  /** 따라 만들기 중이면 탭 대신 진행 패널을 보여준다 (회로판을 가리지 않게) */
  sessionPanel?: React.ReactNode;
}

export function Sidebar({ recommended, result, onPick, allowed, hintOn, hint, onHint, sessionPanel }: SidebarProps) {
  const level = useProfile((s) => s.level)!;
  const spec = levelSpec(level);

  const tabs: { id: Tab; label: string }[] = {
    lessons: [
      { id: "learn" as const, label: "🗺 배우기" },
      { id: "review" as const, label: "🔁 복습" },
      { id: "build" as const, label: "✏️ 연습" },
    ],
    "single-mission": [
      { id: "single" as const, label: "미션" },
      { id: "practice" as const, label: "연습" },
      { id: "parts" as const, label: "부품" },
      { id: "plaza" as const, label: "광장" },
    ],
    projects: [
      { id: "projects" as const, label: "과제" },
      { id: "practice" as const, label: "연습" },
      { id: "parts" as const, label: "부품" },
      { id: "plaza" as const, label: "광장" },
    ],
    drawings:
      level === "pro"
        ? [
            { id: "parts" as const, label: "부품" },
            { id: "bom" as const, label: "BOM" },
            { id: "drawings" as const, label: "도면" },
            { id: "plaza" as const, label: "광장" },
          ]
        : [
            { id: "parts" as const, label: "부품" },
            { id: "challenge" as const, label: "고장 찾기" },
            { id: "drawings" as const, label: "도면" },
            { id: "plaza" as const, label: "광장" },
          ],
  }[spec.learn];

  const [picked, setTab] = useState<Tab>(tabs[0].id);
  const tab = tabs.some((t) => t.id === picked) ? picked : tabs[0].id;

  return (
    <aside
      className={`z-10 flex shrink-0 flex-col border-r border-slate-200 bg-white shadow-sm transition-all ${sessionPanel ? "w-[22rem]" : "w-72"}`}
    >
      <div className="flex items-center justify-between border-b border-slate-100 p-5">
        <Logo />
        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Beta</span>
      </div>

      {sessionPanel ? (
        <div className="flex-1 overflow-y-auto p-4">{sessionPanel}</div>
      ) : (
        <>
          <div className="mx-4 mt-4 flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            {tabs.map((t) => (
              <TabButton key={t.id} active={tab === t.id} onClick={() => setTab(t.id)}>
                {t.label}
              </TabButton>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {tab === "learn" && <LessonMap track={level === "sprout" ? "sprout" : "kid"} />}
            {tab === "single" && <SingleMission hintOn={hintOn} hint={hint} onHint={onHint} />}
            {tab === "parts" &&
              (level === "pro" ? (
                <ProPalette />
              ) : (
                <PartPalette recommended={recommended} onPick={onPick} allowed={allowed} big={spec.playful} />
              ))}
            {tab === "projects" && <ProjectsPanel />}
            {tab === "drawings" && <DrawingsPanel />}
            {tab === "plaza" && <CommunityPanel />}
            {tab === "bom" && <BomPanel result={result} />}
            {tab === "practice" && <PracticePanel />}
            {tab === "review" && <PracticePanel title="복습 문제" />}
            {tab === "build" && (
              <BuildPanel level={level === "sprout" ? "sprout" : "kid"}>
                <PartPalette recommended={recommended} onPick={onPick} allowed={allowed} big={spec.playful} />
              </BuildPanel>
            )}
            {tab === "challenge" && <ChallengePanel />}
          </div>
        </>
      )}
    </aside>
  );
}

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <rect width="26" height="26" rx="7" fill="#0F172A" />
        <path d="M6 8 H13 V18 H20" stroke="#facc15" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
        <circle cx="6" cy="8" r="2" fill="#ef4444" />
        <circle cx="20" cy="18" r="2" fill="#fff" />
      </svg>
      <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">VOLTAIC</h1>
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick(): void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-1 items-center justify-center whitespace-nowrap rounded-lg px-1 py-2 text-xs font-bold transition ${
        active ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
      }`}
    >
      {children}
    </button>
  );
}

function PartPalette({
  recommended,
  onPick,
  allowed,
  big,
}: {
  recommended: ComponentType[];
  onPick(type: ComponentType): boolean;
  allowed?: ComponentType[];
  big: boolean;
}) {
  const addComponent = useEditor((s) => s.addComponent);
  const types = (Object.keys(CATALOG) as ComponentType[]).filter((type) => !allowed || allowed.includes(type));

  return (
    <div className="flex flex-col gap-5">
      {GROUPS.map((g) => {
        const inGroup = types.filter((type) => CATALOG[type].group === g.id);
        if (inGroup.length === 0) return null;
        return (
          <section key={g.id}>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">{g.label}</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {inGroup.map((type) => (
                <button
                  key={type}
                  draggable={!big}
                  onDragStart={(e) => {
                    e.dataTransfer.setData(PART_DRAG_TYPE, type);
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => onPick(type) || addComponent(type)}
                  title={CATALOG[type].tip}
                  className={`group relative flex flex-col items-center gap-1.5 border text-xs font-semibold text-slate-700 transition hover:border-[#1E3A8A] hover:bg-white hover:shadow-md active:scale-95 ${big ? "rounded-2xl p-3 text-[13px]" : "rounded-xl p-2.5"} ${
                    recommended.includes(type) ? "recommend border-amber-400 bg-amber-50" : "border-slate-200 bg-slate-50"
                  }`}
                >
                  {recommended.includes(type) && (
                    <span className="absolute -right-1.5 -top-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-[#0F172A] shadow">
                      추천
                    </span>
                  )}
                  <PartIcon type={type} />
                  {CATALOG[type].label}
                </button>
              ))}
            </div>
          </section>
        );
      })}
      <p className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
        {big
          ? "💡 부품을 누르면 회로판에 놓여요. 마우스를 올리면 설명이 보여요."
          : "💡 클릭하면 가운데에, 끌어다 놓으면 원하는 곳에 놓여요. 마우스를 올리면 부품 설명이 보여요."}
      </p>
    </div>
  );
}

export function PartIcon({ type }: { type: ComponentType }) {
  const { w, h } = FOOTPRINTS[type];
  const preview = { id: "", type, x: 0, y: 0, rot: 0, properties: CATALOG[type].defaults } as AnyComponent;
  return (
    <svg viewBox={`-4 -6 ${w * GRID + 8} ${h * GRID + 12}`} className="h-9 w-full" aria-hidden>
      <PartGraphic component={preview} mode="build" />
    </svg>
  );
}

/** 엔지니어: 고장 찾기와 연습 문제 */
function ChallengePanel() {
  const [part, setPart] = useState<"fault" | "quiz">("fault");
  return (
    <div className="flex flex-col gap-3">
      {part === "fault" && <PromotionCard />}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
        {(
          [
            ["fault", "고장 찾기"],
            ["quiz", "연습 문제"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setPart(id)}
            className={`rounded-lg py-1.5 text-[11px] font-bold ${part === id ? "bg-[#0F172A] text-white shadow" : "text-slate-600"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {part === "fault" ? <FaultPanel /> : <PracticePanel />}
    </div>
  );
}

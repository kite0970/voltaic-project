"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATALOG } from "@/lib/circuit/catalog";
import { measureResistance } from "@/lib/circuit/measure";
import { fmtOhm } from "@/lib/format";
import { type SimulationResult, simulate } from "@/lib/circuit/simulate";
import type { CircuitDoc, ComponentType } from "@/lib/circuit/types";
import { coach } from "@/lib/coach";
import { decodeCircuit, encodeCircuit } from "@/lib/community";
import { type Pt, terminalPoint } from "@/lib/editor/geometry";
import { routeWires, wireTones } from "@/lib/editor/wiring";
import { type FollowState, follow } from "@/lib/follow";
import { lessonById } from "@/lib/lessons";
import { INDUSTRIAL_PARTS, levelSpec } from "@/lib/levels";
import { missionById } from "@/lib/missions";
import { POINTS } from "@/lib/curriculum";
import { PROJECTS } from "@/lib/projects";
import { TEMPLATES } from "@/lib/templates";
import { type ProbeMode, useEditor } from "@/store/editor";
import { buildById, buildKey } from "@/lib/practice";
import { useBatches } from "@/store/batches";
import { useProfile } from "@/store/profile";
import { useProgress } from "@/store/progress";
import { useSession } from "@/store/session";
import { InstrumentPanel } from "../pro/InstrumentPanel";
import { DrawingViewer } from "../levels/DrawingSheet";
import { LessonOverlay, LessonSteps, isValidSession } from "../levels/LessonPanel";
import { LevelChooser } from "../levels/LevelChooser";
import { projectKey } from "../levels/ProjectsPanel";
import { CircuitCanvas } from "./CircuitCanvas";
import { CircuitCanvas3D } from "./CircuitCanvas3D";
import { DiagnosticsBar } from "./DiagnosticsBar";
import { Guide } from "./Guide";
import { Inspector } from "./Inspector";
import { Sidebar } from "./Sidebar";
import { Toolbar } from "./Toolbar";
import { buildBom } from "@/lib/bom";
import { attachVoltaicBridge, postToHost } from "@/lib/embed/bridge";

/** 왕초보가 수업 밖에서 놀 때 보여줄 기본 부품 */
const SPROUT_PARTS: ComponentType[] = ["battery", "lamp", "led", "resistor", "slideSwitch", "dcMotor", "ammeter"];

/** 이만큼 아무것도 못 하고 있으면 글자 안내를 보여준다 */
const IDLE_TEXT_MS = 12_000;

export default function Editor() {
  const level = useProfile((s) => s.level);
  useSharedLink();
  if (!level) return <LevelChooser />;
  return <Workspace />;
}

function Workspace() {
  const level = useProfile((s) => s.level)!;
  const display = useProfile((s) => s.display);
  const spec = levelSpec(level);
  const doc = useEditor((s) => s.doc);
  const view = useEditor((s) => s.view);
  const pending = useEditor((s) => s.pending);
  const toasts = useEditor((s) => s.toasts);
  const guideLines = useEditor((s) => s.guideLines);
  const probe = useEditor((s) => s.probe);
  const rawSession = useSession((s) => s.session);
  const single = useProgress((s) => s.single);
  const [startChosen, setStartChosen] = useState(false);
  const [hintFor, setHintFor] = useState<string | null>(null);
  const schematic = view === "schematic";
  const beginner = level === "sprout" || level === "kid";

  // 저장된 수업 진행이 지금 수업 내용과 맞지 않으면 버린다 (예전 버전에서 넘어온 경우)
  const session = rawSession && isValidSession(rawSession) ? rawSession : null;
  useEffect(() => {
    if (rawSession && !isValidSession(rawSession)) useSession.getState().end();
  }, [rawSession]);

  // 왕초보·초보는 내부 저항 없는 배터리로 계산해 3V·0.3A처럼 딱 떨어지게 보여준다
  const result = useMemo(() => simulate(doc, { idealBattery: beginner }), [doc, beginner]);
  const resultRef = useRef(result);
  resultRef.current = result;

  useEffect(() => {
    return attachVoltaicBridge(() => resultRef.current);
  }, []);

  useEffect(() => {
    postToHost({
      type: "voltaic:circuit-change",
      doc,
      code: encodeCircuit(doc),
      result,
      bom: buildBom(doc, result),
    });
  }, [doc, result]);

  const guide = useMemo(() => coach(doc, result, pending), [doc, result, pending]);

  // 따라 만들기 (수업·회로 광장·미션 답안) 또는 견습 메이커의 시간차 힌트
  const hintOn = level === "apprentice" && !session && hintFor === single;
  const followState: FollowState | null = useMemo(() => {
    if (session) return follow(session.target, doc, pending);
    if (hintOn) {
      const mission = missionById(single);
      return mission ? follow(mission.solution(), doc, pending) : null;
    }
    return null;
  }, [session, hintOn, single, doc, pending]);
  const following = !!followState && !followState.complete && (!session || session.phase === "build" || session.phase === "tasks");

  // 어떤 안내를 회로판에 그릴지: 따라 만들기 > 자유 만들기 가이드(수준·표시 설정에 따라)
  const coachVisible = !session && !schematic && spec.learn !== "single-mission" && level !== "pro" && display.guidePanel;
  const terminals = following ? followState!.terminals : coachVisible ? guide.terminals : [];
  const ghostKeys = useMemo(
    () => (following ? followState!.ghostWires : coachVisible || guideLines ? (guide.ghostWires ?? []) : []),
    [following, followState, coachVisible, guideLines, guide],
  );
  const palette = following ? followState!.palette : coachVisible ? guide.palette : [];
  const drawGuideLayer = level !== "pro" && !probe && (following || guideLines || coachVisible);

  // 한동안 아무 변화가 없을 때만 글자 안내를 보여준다
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    setIdle(false);
    const t = setTimeout(() => setIdle(true), IDLE_TEXT_MS);
    return () => clearTimeout(t);
  }, [doc, pending, session?.phase]);

  // 배선 경로는 위치와 연결에만 의존하므로, 속성(저항값 등)만 바뀌면 다시 라우팅하지 않는다
  const layoutKey = JSON.stringify([doc.components.map((c) => [c.id, c.type, c.x, c.y, c.rot]), doc.wires]);
  const routed = useMemo(() => routeWires(doc), [layoutKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const tones = useMemo(() => wireTones(doc.components, doc.wires), [layoutKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const guideLayer = useMemo(() => {
    if (!drawGuideLayer) return undefined;
    const at = (k: string): Pt | null => {
      const [id, t] = k.split(":");
      const c = doc.components.find((x) => x.id === id);
      return c ? terminalPoint(c, t) : null;
    };
    const ghostPairs = ghostKeys.flatMap(([a, b]) => {
      const pa = at(a);
      const pb = at(b);
      return pa && pb ? [[pa, pb] as [Pt, Pt]] : [];
    });
    const cutWire = !following && guide.cutWire ? routed.find((r) => r.wire.id === guide.cutWire) : undefined;
    const cut =
      cutWire && guide.action?.kind === "insert" ? { points: cutWire.points, label: `✂ 이 선 사이에 ${guide.action.id} 넣기` } : undefined;
    return { ghostPairs, cut, showText: idle, playful: spec.playful };
  }, [drawGuideLayer, ghostKeys, following, guide, doc.components, routed, idle, spec.playful]);

  // 왕초보 따라 만들기: 안내한 단자만 누를 수 있게
  const strictTerminals =
    session?.strict && session.phase === "build" && followState && !followState.complete ? followState.terminals.join(",") : null;
  useEffect(() => {
    useEditor.getState().setLock(strictTerminals === null ? null : strictTerminals ? strictTerminals.split(",") : []);
  }, [strictTerminals]);

  // 부품 상자 클릭: 따라 만들기 중이면 완성 그림의 자리에 그대로 놓는다
  const placeStep = following && followState!.step?.kind === "place" ? followState!.step.component : null;
  const onPick = useCallback(
    (type: ComponentType) => {
      if (placeStep?.type === type) {
        useEditor.getState().placeExact(placeStep);
        return true;
      }
      if (session?.strict && session.phase === "build") {
        useEditor.getState().toast("지금은 반짝이는 부품을 눌러요 ✨");
        return true;
      }
      return false;
    },
    [placeStep, session],
  );
  const allowed: ComponentType[] | undefined =
    level === "sprout"
      ? session
        ? [...new Set(session.target.components.map((c) => c.type))]
        : SPROUT_PARTS
      : spec.playful
        ? (Object.keys(CATALOG) as ComponentType[]).filter((t) => !(INDUSTRIAL_PARTS as readonly string[]).includes(t))
        : undefined;

  // 새로 끊어진 퓨즈는 리셋할 때까지 끊어진 상태로 남는다. 릴레이 상태도 저장해 자기유지를 만든다
  useEffect(() => {
    const { setProps } = useEditor.getState();
    for (const id of result.newlyBlownFuses) {
      const c = useEditor.getState().doc.components.find((x) => x.id === id);
      setProps(id, c?.type === "fuse" ? { blown: true } : { tripped: true }, false);
    }
    for (const { id, energized } of result.relayChanges) setProps(id, { energized }, false);
  }, [result.newlyBlownFuses, result.relayChanges]);
  useTimers(doc, result);

  useMissionChecks(doc, result, !!session);
  useKeyboardShortcuts();

  const lesson = session?.lessonId ? lessonById(session.lessonId) : undefined;
  const highlight = session && (session.phase === "learn" || session.phase === "tasks") ? lesson?.quantity : undefined;
  // 실험 중: 눌러야 할 부품을 반짝인다
  const focusType = session?.phase === "tasks" ? lesson?.tasks[session.index]?.focus : undefined;
  const focus = focusType ? doc.components.filter((c) => c.type === focusType).map((c) => c.id) : undefined;
  const onHint = useCallback(() => setHintFor(useProgress.getState().single), []);

  return (
    <div data-level={level} className="flex h-screen w-screen overflow-hidden bg-slate-50 font-sans text-slate-800">
      <Sidebar
        recommended={palette}
        result={result}
        onPick={onPick}
        allowed={allowed}
        hintOn={hintOn}
        hint={hintOn ? followState : null}
        onHint={onHint}
      />
      <main className="relative flex min-w-0 flex-1 flex-col bg-[#F8FAFC]">
        <Toolbar result={result} />
        <div className="relative min-h-0 flex-1">
          {view === "3d" ? (
            <CircuitCanvas3D
              routed={routed}
              tones={tones}
              result={result}
              coachTerminals={terminals}
              probe={probe}
              onProbe={useEditor.getState().probeAt}
            />
          ) : (
            <CircuitCanvas
              routed={routed}
              tones={tones}
              result={result}
              coachTerminals={terminals}
              guideLayer={guideLayer}
              playful={beginner}
              focus={focus}
              probe={probe}
              onProbe={useEditor.getState().probeAt}
            />
          )}
          <Inspector result={result} />
          {session ? (
            <>
              {followState && session.phase !== "preview" && session.phase !== "clear" && (
                <div
                  className="absolute left-5 top-5 z-20 w-80 rounded-3xl border-2 border-amber-300 bg-white/95 p-4 shadow-xl backdrop-blur"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <LessonSteps session={session} follow={followState} doc={doc} result={result} />
                </div>
              )}
              <LessonOverlay session={session} />
            </>
          ) : coachVisible && spec.playful && doc.components.length === 0 && !startChosen ? (
            <StartChooser onFree={() => setStartChosen(true)} />
          ) : coachVisible ? (
            <Guide state={guide} />
          ) : null}
          {probe && <TesterReadout probe={probe} result={result} doc={doc} />}
          <Toasts toasts={toasts} />
        </div>
        {level === "pro" ? (
          <InstrumentPanel result={result} />
        ) : (
          <DiagnosticsBar result={result} highlight={highlight} friendly={beginner} />
        )}
      </main>
      <DrawingViewer />
    </div>
  );
}

/** 타이머 릴레이: 코일에 전원이 들어온 채로 설정 시간이 지나면 접점을 닫는다 */
function useTimers(doc: CircuitDoc, result: SimulationResult) {
  const running = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const { setProps } = useEditor.getState();
    const live = new Set<string>();
    for (const c of doc.components) {
      if (c.type !== "timer") continue;
      live.add(c.id);
      const powered = !!result.components[c.id]?.powered;
      const handle = running.current.get(c.id);
      if (powered && !c.properties.elapsed && !handle) {
        running.current.set(
          c.id,
          setTimeout(() => {
            running.current.delete(c.id);
            setProps(c.id, { elapsed: true }, false);
          }, c.properties.delay * 1000),
        );
      } else if (!powered) {
        if (handle) {
          clearTimeout(handle);
          running.current.delete(c.id);
        }
        if (c.properties.elapsed) setProps(c.id, { elapsed: false }, false);
      }
    }
    for (const [id, handle] of running.current) {
      if (!live.has(id)) {
        clearTimeout(handle);
        running.current.delete(id);
      }
    }
  }, [doc, result]);
}

/** 테스터기 표시: 전압(전원 ON) 또는 저항·통전(전원 분리 후) */
function TesterReadout({
  probe,
  result,
  doc,
}: {
  probe: { red?: string; black?: string; mode: ProbeMode };
  result: SimulationResult;
  doc: CircuitDoc;
}) {
  const { red, black, mode } = probe;
  const both = !!red && !!black;
  let display = "-.--";
  let unit = mode === "V" ? "V" : mode === "R" ? "Ω" : "";
  let beep = false;
  if (both && mode === "V") {
    display = ((result.nodeVoltages[red] ?? 0) - (result.nodeVoltages[black] ?? 0)).toFixed(2);
  } else if (both) {
    const ohms = measureResistance(doc, red, black);
    beep = ohms !== null && ohms < 1;
    if (mode === "R") {
      if (ohms === null) {
        display = "OL";
        unit = "";
      } else {
        display = fmtOhm(ohms).replace("Ω", "");
      }
    } else {
      display = beep ? "삑 ♪" : "—";
    }
  }
  const setMode = useEditor.getState().setProbeMode;
  return (
    <div
      className={`absolute bottom-4 left-5 z-20 flex items-center gap-3 rounded-2xl border-2 border-[#0F172A] bg-amber-300 p-3 shadow-xl ${beep && mode === "beep" ? "recommend" : ""}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="min-w-[8.5rem] rounded-lg bg-[#ecfccb] px-4 py-2 text-right font-mono text-2xl font-black text-[#0F172A]">
        {display} <span className="text-base">{unit}</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-1">
          {(
            [
              ["V", "DC V"],
              ["R", "Ω"],
              ["beep", "통전"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-md px-2 py-1 text-[11px] font-black ${mode === m ? "bg-[#0F172A] text-white" : "bg-white/60 text-[#0F172A]"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-[11px] font-bold text-[#0F172A]">
          <span className="text-red-700">● {red ?? "빨간 리드"}</span> → ● {black ?? "검은 리드"}
        </p>
        <p className="text-[10px] font-semibold text-[#0F172A]/70">
          {mode === "V" ? "전원 ON 상태 전압" : "전원을 분리하고 측정 (배터리 제외)"}
        </p>
      </div>
      <button
        onClick={() => useEditor.getState().toggleProbe(false)}
        className="rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-[11px] font-bold text-white"
      >
        끄기
      </button>
    </div>
  );
}

/** 자동 판정: 견습은 지금 미션 하나(풀면 전기 적립), 메이커는 실무 과제 */
function useMissionChecks(doc: CircuitDoc, result: SimulationResult, inSession: boolean) {
  const level = useProfile((s) => s.level);
  useEffect(() => {
    // 따라 만들기는 완성 그림을 잠깐 불러오므로 판정하지 않는다
    if (inSession) return;
    const { completed, complete, single } = useProgress.getState();
    const { toast } = useEditor.getState();
    if (level === "sprout" || level === "kid") {
      const b = buildById(useBatches.getState().activeBuild ?? "");
      const key = b && buildKey(level, b.id);
      if (b && key && !useProfile.getState().solved[key] && b.check(doc, result)) {
        useProfile.getState().award(key, POINTS.build);
        toast(`🎉 연습 완료: ${b.title} (+${POINTS.build}점)`, "celebrate");
      }
    } else if (level === "apprentice") {
      const m = missionById(single);
      if (m && !completed[m.id] && m.check(doc, result)) {
        complete(m.id);
        useProfile.getState().award(`apprentice:mission:${m.id}`, POINTS.mission);
        toast(`🎉 미션 완료: ${m.title}`, "celebrate");
      }
    } else if (level === "maker") {
      for (const p of PROJECTS) {
        if (completed[projectKey(p.id)] || !p.check(doc)) continue;
        complete(projectKey(p.id));
        useProfile.getState().award(`maker:project:${p.id}`, POINTS.project);
        toast(`✅ 실무 과제 통과: ${p.title} (+${POINTS.project}점)`, "success");
      }
    }
  }, [doc, result, level, inSession]);
}

/** 공유 링크(#c=…)로 들어오면 그 회로를 연다 */
function useSharedLink() {
  useEffect(() => {
    const match = location.hash.match(/^#c=(.+)$/);
    if (!match) return;
    const shared = decodeCircuit(match[1]);
    history.replaceState(null, "", location.pathname + location.search);
    if (!shared) return;
    useSession.getState().end();
    useEditor.getState().loadDoc(shared);
    useEditor.getState().toast("공유받은 회로를 열었어요");
  }, []);
}

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable) return;
      const s = useEditor.getState();
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        s.redo();
      } else if (e.key === "Escape") {
        s.cancelPending();
        s.select(null);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (s.selection) {
          e.preventDefault();
          s.removeSelection();
        }
      } else if (e.key.toLowerCase() === "r" && !mod && s.selection?.kind === "component") {
        s.rotateComponent(s.selection.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** 처음 화면: 자유롭게 만들기(가이드) 또는 예제 */
function StartChooser({ onFree }: { onFree(): void }) {
  const loadDoc = useEditor((s) => s.loadDoc);
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-50/60 p-8 backdrop-blur-[2px]">
      <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 shadow-2xl">
        <p className="text-center text-xl font-extrabold text-[#0F172A]">무엇을 만들어 볼까요?</p>
        <p className="mt-1 text-center text-xs text-slate-500">처음이라면 가이드를 따라 하나씩 만들어 보세요.</p>

        <button
          onClick={onFree}
          className="mt-6 flex w-full items-center gap-4 rounded-2xl bg-[#0F172A] p-5 text-left text-white shadow-lg transition hover:bg-[#1E3A8A]"
        >
          <span className="text-3xl">🧭</span>
          <span>
            <b className="block text-base">자유롭게 만들기</b>
            <span className="text-xs text-slate-300">원하는 부품으로 시작하면 STEP 1 → 5 가이드가 다음 할 일을 알려줘요</span>
          </span>
        </button>

        <p className="mb-2 mt-6 text-[11px] font-bold uppercase tracking-wider text-slate-400">또는 예제로 시작</p>
        <div className="grid grid-cols-5 gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              onClick={() => loadDoc(t.build())}
              className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px] font-bold text-slate-700 transition hover:border-[#1E3A8A] hover:bg-white hover:shadow-md"
            >
              <span className="mb-1 block text-2xl">{t.emoji}</span>
              {t.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Toasts({ toasts }: { toasts: { id: number; text: string; tone: string }[] }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-5 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast-in rounded-xl px-4 py-2.5 text-xs font-bold shadow-lg ${
            t.tone === "celebrate"
              ? "bg-amber-400 text-[#0F172A]"
              : t.tone === "success"
                ? "bg-emerald-600 text-white"
                : "bg-[#0F172A] text-white"
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

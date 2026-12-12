"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { PartIcon, btn, imgOf } from "../../design/kit";
import { sfx } from "../../design/sound";
import { itemsOf, type ObjectDef } from "../objects";
import { freshKit, progress, useProgress, type Kit } from "../progress";
import { CheckMark } from "../CheckMark";

const ObjectOpen3D = dynamic(() => import("./ObjectOpen3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 불러오는 중…</div>,
});

/**
 * 제품 분리와 조립. 4단계와 5단계가 같은 상태(progress.kit)를 나눠 쓴다.
 * - open (4단계): 결합 나사 4개를 풀고 커버를 분리한다. 자르거나 단면으로 보지 않는다.
 * - insert (4단계): 회로 부품을 골라 제자리 칸에 넣고, 전선을 하나씩 잇는다. 회로와 상관없는 부품은 이미 제자리에 있다.
 * - close (5단계): 배선을 정리하고 덮개를 닫은 뒤 나사를 하나씩 조인다.
 */
export type KitMode = "open" | "insert" | "close";

const STEP_NAMES: Record<KitMode, string[]> = {
  open: ["결합 나사 풀기", "커버 분리"],
  insert: ["회로 부품 배치", "전선 연결"],
  close: ["배선 정리", "덮개 닫기", "나사 조이기"],
};

const termName = (id: string, t: "a" | "b") => (id.startsWith("BT") ? (t === "b" ? " +극" : " -극") : "");

export function ObjectKit({ obj, mode }: { obj: ObjectDef; mode: KitMode }) {
  const prog = useProgress();
  const kit: Kit = prog.kit && prog.kit.obj === obj.id ? prog.kit : freshKit(obj.id);
  const save = (k: Kit) => progress.setKit(k);
  const items = useMemo(() => itemsOf(obj), [obj]);
  const elec = items.filter((i) => i.kind === "elec");
  const fixed = items.filter((i) => i.kind === "fixed");
  const wires = obj.circuit.wires;
  const [pick, setPick] = useState<string | null>(null);
  const [say, setSay] = useState<string | null>(null);

  const out = kit.screws.filter(Boolean).length;
  const allOut = out === kit.screws.length;
  const allIn = elec.every((i) => kit.placed.includes(i.key));
  const allWired = wires.every((w) => kit.wired.includes(w.id));
  const tight = kit.tight.filter(Boolean).length;

  // 단계: 모드마다 0부터
  const step = mode === "open" ? (kit.open || kit.closed ? 2 : allOut ? 1 : 0) : mode === "insert" ? (allIn && allWired ? 2 : allIn ? 1 : 0) : kit.closed && tight === 4 ? 3 : kit.closed ? 2 : kit.tidy ? 1 : 0;
  const finished = step >= STEP_NAMES[mode].length;

  // 나사가 다 빠지면 커버를 분리한다
  useEffect(() => {
    if (mode !== "open" || !allOut || kit.open || kit.closed) return;
    const t = setTimeout(() => progress.setKit({ ...kit, open: true }), 700);
    return () => clearTimeout(t);
  }, [mode, allOut, kit]);
  useEffect(() => {
    if (mode === "insert" && allIn && allWired) progress.insertedDone();
    if (mode === "close" && kit.closed && tight === 4) progress.assemblyDone();
  }, [mode, allIn, allWired, kit.closed, tight]);

  const screw = (i: number) => {
    if (mode === "open" && !kit.screws[i] && !kit.closed) {
      sfx.click();
      save({ ...kit, screws: kit.screws.map((v, k) => v || k === i) });
    } else if (mode === "close" && kit.closed && !kit.tight[i]) {
      sfx.click();
      save({ ...kit, tight: kit.tight.map((v, k) => v || k === i) });
    }
  };
  const slot = (key: string) => {
    if (mode !== "insert" || !kit.open || kit.placed.includes(key)) return;
    const it = items.find((x) => x.key === key)!;
    if (!pick) {
      sfx.warn();
      setSay(`오른쪽 목록에서 넣을 부품을 먼저 고르십시오. 이 칸은 ${it.name} 자리입니다.`);
      return;
    }
    if (pick !== key) {
      sfx.warn();
      setSay(`이 칸은 ${it.name} 자리입니다. 고른 부품과 번호가 같은 칸에 넣으십시오.`);
      return;
    }
    sfx.ok();
    setSay(null);
    setPick(null);
    save({ ...kit, placed: [...kit.placed, key] });
  };
  const connect = (id: string) => {
    if (!allIn || kit.wired.includes(id)) return;
    sfx.click();
    save({ ...kit, wired: [...kit.wired, id] });
  };

  const locked = mode === "insert" ? !(kit.open || kit.closed) : mode === "close" ? !prog.inserted : false;
  const steps = STEP_NAMES[mode];
  const todo =
    mode === "open"
      ? ["결합 나사 4개를 눌러 풉니다", "커버를 들어 옆에 내려놓는 중입니다", "커버 분리를 완료했습니다. 아래 작업판에서 회로를 직접 연결하십시오"][step]
      : mode === "insert"
        ? [pick ? "고른 부품과 번호가 같은 노란 칸을 누르십시오" : "오른쪽 목록에서 넣을 부품을 고르십시오", "부품 사이 전선을 순서대로 연결하십시오", "회로 부품과 전선을 하우징에 모두 넣었습니다. 5단계에서 덮개를 닫습니다"][step]
        : ["전선을 정리해 덮개에 끼이지 않게 합니다", "덮개를 닫습니다", "나사 4개를 눌러 조입니다", "덮개 닫기가 완료되었습니다. 아래 최종 점검 항목을 확인하십시오."][step];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <ol className="flex flex-wrap gap-1" aria-label="진행 순서">
          {steps.map((t, i) => (
            <li key={t} className={`flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-caption font-bold ${i === step ? "bg-accent-soft text-ink ring-1 ring-ink" : i < step ? "text-ink" : "text-ink-3"}`}>
              <span className={`num ${i === step ? "text-accent-ink" : ""}`}>{String(i + 1).padStart(2, "0")}</span>
              {t}
              {i < step && <CheckMark label="완료" />}
            </li>
          ))}
        </ol>
        <div className="relative h-[clamp(340px,36vw,500px)] overflow-hidden rounded-md border border-line-strong bg-surface-sunken">
          <ObjectOpen3D obj={obj} kit={kit} mode={mode} pick={pick} onScrew={screw} onSlot={slot} />
          <span className="absolute left-3 top-3 rounded-sm bg-surface/90 px-2.5 py-1 text-caption font-bold text-ink-2">
            {mode === "open" && step === 0 ? `나사를 눌러 풉니다 (${out}/4)` : mode === "close" && step === 2 ? `나사를 눌러 조입니다 (${tight}/4)` : `${obj.name} ${finished ? "완료" : steps[Math.min(step, steps.length - 1)]}`}
          </span>
          {say && <span className="absolute inset-x-3 bottom-3 rounded-sm border border-ink bg-surface px-3 py-2 text-caption font-semibold text-ink">{say}</span>}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-md border border-line bg-surface p-4">
          <p className="text-caption font-semibold text-ink-3">지금 할 일</p>
          <p className="mt-1 text-title font-bold">{locked ? (mode === "insert" ? "위에서 커버를 먼저 분리하십시오" : "4단계에서 회로 부품과 전선을 먼저 넣으십시오") : todo}</p>
          {!locked && (
            <div className="mt-4 flex flex-wrap gap-3">
              {mode === "open" && step === 0 && (
                <button type="button" className={btn.secondary} onClick={() => (sfx.click(), save({ ...kit, screws: [true, true, true, true] }))}>
                  나사 모두 풀기
                </button>
              )}
              {mode === "close" && step === 0 && (
                <button type="button" className={btn.primary} onClick={() => (sfx.ok(), save({ ...kit, tidy: true }))}>
                  전선 정리하기
                </button>
              )}
              {mode === "close" && step === 1 && (
                <button type="button" className={btn.primary} onClick={() => (sfx.ok(), save({ ...kit, open: false, closed: true }))}>
                  덮개 닫기
                </button>
              )}
              {mode === "close" && step === 2 && (
                <button type="button" className={btn.secondary} onClick={() => (sfx.click(), save({ ...kit, tight: [true, true, true, true] }))}>
                  나사 모두 조이기
                </button>
              )}
              {mode === "close" && finished && (
                <a href="#ready" className={btn.primary}>
                  최종 점검으로 ↓
                </a>
              )}
            </div>
          )}
        </div>

        {mode === "insert" && !locked && (
          <>
            <div>
              <p className="text-caption font-semibold text-ink-3">직접 연결해 넣을 전기 부품 {elec.length}종</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {elec.map((it) => {
                  const done = kit.placed.includes(it.key);
                  const on = pick === it.key;
                  return (
                    <li key={it.key}>
                      <button
                        type="button"
                        disabled={done}
                        aria-pressed={on}
                        onClick={() => (sfx.click(), setSay(null), setPick(on ? null : it.key))}
                        className={`flex w-full items-center gap-3 rounded-sm border px-2.5 py-2 text-left transition ${done ? "border-ok bg-ok-soft" : on ? "border-ink bg-accent-soft" : "border-line-strong bg-surface hover:border-ink"}`}
                      >
                        <span className="num shrink-0 rounded-sm bg-accent px-1.5 text-[12px] font-bold text-ink ring-1 ring-ink">{String(it.no).padStart(2, "0")}</span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                          <PartIcon id={imgOf(it.part!, false)} size={32} />
                        </span>
                        <span className="flex-1 text-body font-bold">{it.name}</span>
                        <span className="text-caption font-bold">{done ? "배치됨" : on ? "선택됨" : "선택"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className={allIn ? "" : "opacity-50"}>
              <p className="text-caption font-semibold text-ink-3">
                전선 연결{" "}
                <span className="num">
                  {kit.wired.length}/{wires.length}
                </span>
                {!allIn && " (부품을 모두 배치하면 열립니다)"}
              </p>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {wires.map((w, i) => {
                  const done = kit.wired.includes(w.id);
                  const plus = (w.a.p.startsWith("BT") && w.a.t === "b") || (w.b.p.startsWith("BT") && w.b.t === "b");
                  return (
                    <li key={w.id}>
                      <button
                        type="button"
                        disabled={!allIn || done}
                        onClick={() => connect(w.id)}
                        className={`flex w-full items-center gap-2 rounded-sm border px-2.5 py-2 text-left text-caption font-semibold ${done ? "border-ok bg-ok-soft text-ink" : allIn ? "border-line-strong bg-surface hover:border-ink" : "border-line bg-surface text-ink-3"}`}
                      >
                        <span className={`h-2.5 w-6 shrink-0 rounded-sm ${plus ? "bg-danger" : "bg-ink"}`} aria-hidden />
                        <span className="flex-1">
                          {String(i + 1).padStart(2, "0")} {w.a.p}
                          {termName(w.a.p, w.a.t)}에서 {w.b.p}
                          {termName(w.b.p, w.b.t)}까지
                        </span>
                        <span className={done ? "text-ok-ink" : "text-ink-3"}>{done ? "연결됨" : "미연결"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}

        {mode !== "close" && (
          <div>
            <p className="text-caption font-semibold text-ink-3">제품 기본 고정 부품</p>
            <ul className="mt-2 flex flex-col gap-1">
              {fixed.map((it) => (
                <li key={it.key} className="flex items-start gap-2">
                  <span className="num mt-0.5 shrink-0 rounded-sm bg-surface-sunken px-1.5 text-[12px] font-bold text-ink-2 ring-1 ring-line-strong">{String(it.no).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <span className="block text-body font-semibold">{it.name}</span>
                    <span className="block text-caption text-ink-3">{it.note}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {(mode === "close" || (mode === "insert" && finished)) && (
          <button type="button" className={`${btn.ghost} self-start`} onClick={() => (sfx.click(), setPick(null), progress.resetKit(obj.id))}>
            분리부터 다시 하기
          </button>
        )}
      </div>
    </div>
  );
}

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
 * - open (4단계): 결합 나사 4개를 풀고 커버를 분리한 뒤, 트레이의 회로 부품을 끌어다 제품 안 제자리에 넣고 전선을 하나씩 잇는다.
 *   제자리에 가까이 가져가면 자석처럼 붙는다. 회로와 상관없는 부품은 이미 제자리에 있다.
 * - close (5단계): 배선을 정리하고 덮개를 닫은 뒤 나사를 하나씩 조인다.
 */
export type KitMode = "open" | "close";

const STEP_NAMES: Record<KitMode, string[]> = {
  open: ["결합 나사 풀기", "커버 분리", "부품 끼워 넣기"],
  close: ["배선 정리", "덮개 닫기", "나사 조이기"],
};

export function ObjectKit({ obj, mode, next }: { obj: ObjectDef; mode: KitMode; next?: React.ReactNode }) {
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
  const opened = kit.open || kit.closed;
  const step = mode === "open" ? (!allOut && !opened ? 0 : !opened ? 1 : !allIn ? 2 : 3) : kit.closed && tight === 4 ? 3 : kit.closed ? 2 : kit.tidy ? 1 : 0;
  const finished = step >= STEP_NAMES[mode].length;

  // 나사가 다 빠지면 커버를 분리한다
  useEffect(() => {
    if (mode !== "open" || !allOut || kit.open || kit.closed) return;
    const t = setTimeout(() => progress.setKit({ ...kit, open: true }), 700);
    return () => clearTimeout(t);
  }, [mode, allOut, kit]);
  useEffect(() => {
    // 부품을 모두 넣으면 전선 자리도 이어 둔다 (전선 배선은 다음 단계 작업판에서 직접 한다)
    if (mode === "open" && allIn && !allWired) progress.setKit({ ...kit, wired: wires.map((w) => w.id) });
    if (mode === "open" && allIn) progress.insertedDone();
    if (mode === "close" && kit.closed && tight === 4) progress.assemblyDone();
  }, [mode, allIn, allWired, kit, wires, tight]);

  const screw = (i: number) => {
    if (mode === "open" && !kit.screws[i] && !kit.closed) {
      sfx.click();
      save({ ...kit, screws: kit.screws.map((v, k) => v || k === i) });
    } else if (mode === "close" && kit.closed && !kit.tight[i]) {
      sfx.click();
      save({ ...kit, tight: kit.tight.map((v, k) => v || k === i) });
    }
  };
  const canPlace = mode === "open" && kit.open && !kit.closed;
  const place = (key: string) => {
    sfx.ok();
    setSay(null);
    setPick(null);
    save({ ...kit, placed: [...kit.placed, key] });
  };
  const nameOf = (key: string) => items.find((x) => x.key === key)!.name;
  const noOf = (key: string) => String(items.find((x) => x.key === key)!.no).padStart(2, "0");
  // 자리를 눌러 넣기 (끌기가 어려울 때): 부품을 먼저 고르고 같은 번호 자리를 누른다
  const slot = (key: string) => {
    if (!canPlace || kit.placed.includes(key)) return;
    if (!pick) {
      sfx.warn();
      setSay(`이 자리는 ${nameOf(key)} 자리입니다. 트레이에서 부품을 끌어 오거나, 목록에서 부품을 먼저 고르십시오.`);
      return;
    }
    if (pick !== key) {
      sfx.warn();
      setSay(`이 자리는 ${nameOf(key)} 자리입니다. 고른 부품은 ${noOf(pick)}번 자리에 넣으십시오.`);
      return;
    }
    place(key);
  };
  // 끌어 놓기: 제자리면 붙고, 다른 자리나 빈 곳이면 트레이로 돌아간다
  const drop = (key: string, at: string | null) => {
    if (!canPlace || kit.placed.includes(key)) return;
    if (at === key) return place(key);
    sfx.warn();
    setPick(key);
    setSay(at ? `이 자리는 ${nameOf(at)} 자리입니다. ${nameOf(key)} 부품은 강조된 ${noOf(key)}번 자리에 넣으십시오.` : `${nameOf(key)} 부품을 강조된 ${noOf(key)}번 자리 가까이 가져가면 자석처럼 붙습니다.`);
  };
  const pickPart = (key: string) => {
    if (!canPlace || kit.placed.includes(key)) return;
    sfx.click();
    setSay(null);
    setPick(pick === key ? null : key);
  };

  const locked = mode === "close" ? !prog.inserted : false;
  const steps = STEP_NAMES[mode];
  const todo =
    mode === "open"
      ? [
          "결합 나사 4개를 눌러 풉니다",
          "커버를 들어 옆에 내려놓는 중입니다",
          pick ? `${nameOf(pick)} 부품을 강조된 ${noOf(pick)}번 자리로 끌어 놓으십시오` : "트레이의 부품을 끌어다 제품 안 같은 번호 자리에 놓으십시오",
          "부품을 모두 넣었습니다. 다음 5단계에서 덮개를 결합하고 동작을 확인하십시오",
        ][step]
      : ["전선을 정리해 덮개에 끼이지 않게 합니다", "덮개를 닫습니다", "나사 4개를 눌러 조입니다", "덮개 결합이 끝났습니다. 아래에서 PB1을 눌러 동작을 확인하십시오."][step];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="relative h-[clamp(340px,36vw,500px)] overflow-hidden rounded-md border border-line-strong bg-surface-sunken">
          <ObjectOpen3D obj={obj} kit={kit} mode={mode} pick={pick} onScrew={screw} onSlot={slot} onPick={pickPart} onDrop={drop} />
          {/* 진행 순서와 지금 할 일을 작업 화면 위에 바로 적는다 */}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3">
            <ol className="order-2 flex flex-wrap items-center justify-end gap-x-4 gap-y-1" aria-label="진행 순서">
              {steps.map((t, i) => (
                <li key={t} className={`flex items-center gap-1.5 text-caption ${i === step ? "text-body font-bold text-ink" : i < step ? "font-semibold text-ink-2" : "font-semibold text-ink-3"}`}>
                  <span className={`num ${i === step ? "text-accent-ink" : ""}`}>{String(i + 1).padStart(2, "0")}</span>
                  {t}
                  {i < step && <CheckMark label="완료" />}
                </li>
              ))}
            </ol>
            <span className="order-1 rounded-sm bg-ink px-2.5 py-1 text-caption font-bold text-surface">
              {mode === "open" && step === 0
                ? `나사를 눌러 풉니다 (${out}/4)`
                : mode === "close" && step === 2
                  ? `나사를 눌러 조입니다 (${tight}/4)`
                  : `${obj.name} ${finished ? "완료" : steps[Math.min(step, steps.length - 1)]}`}
            </span>
          </div>
          {say && <span className="absolute inset-x-3 bottom-3 rounded-sm border border-ink bg-surface px-3 py-2 text-caption font-semibold text-ink">{say}</span>}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-md border border-line bg-surface p-4">
          <p className="text-caption font-semibold text-ink-3">지금 할 일</p>
          <p className="mt-1 text-title font-bold">{locked ? "4단계에서 회로 부품과 전선을 먼저 넣으십시오" : todo}</p>
          {mode === "open" && step === 2 && <p className="mt-2 text-caption text-ink-2">제자리에 가까이 가져가면 자석처럼 붙습니다. 끌기가 어려우면 목록에서 부품을 고른 뒤 같은 번호 자리를 누르십시오.</p>}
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
              {mode === "open" && finished && next}
              {mode === "close" && finished && (
                <a href="#run" className={btn.primary}>
                  동작 확인으로 ↓
                </a>
              )}
            </div>
          )}
        </div>

        {mode === "open" && step >= 2 && (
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
                        onClick={() => pickPart(it.key)}
                        className={`flex w-full items-center gap-3 rounded-sm border px-2.5 py-2 text-left transition ${done ? "border-ok bg-ok-soft" : on ? "border-ink bg-accent-soft" : "border-line-strong bg-surface hover:border-ink"}`}
                      >
                        <span className="num shrink-0 rounded-sm bg-accent px-1.5 text-[12px] font-bold text-ink ring-1 ring-ink">{String(it.no).padStart(2, "0")}</span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                          <PartIcon id={imgOf(it.part!, false)} size={32} />
                        </span>
                        <span className="flex-1 text-body font-bold">{it.name}</span>
                        <span className="text-caption font-bold">{done ? "넣음" : on ? "선택됨" : "선택"}</span>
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
        {(mode === "close" || (mode === "open" && finished)) && (
          <button type="button" className={`${btn.ghost} self-start`} onClick={() => (sfx.click(), setPick(null), mode === "close" ? progress.redoAssembly() : progress.resetKit(obj.id))}>
            {mode === "close" ? "배선 정리부터 다시 하기" : "분리부터 다시 하기"}
          </button>
        )}
      </div>
    </div>
  );
}

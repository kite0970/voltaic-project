"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { PartIcon, btn, imgOf } from "../../design/kit";
import { sfx } from "../../design/sound";
import { itemsOf, type ObjectDef } from "../objects";
import type { OpenState } from "./ObjectOpen3D";

const ObjectOpen3D = dynamic(() => import("./ObjectOpen3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 불러오는 중…</div>,
});

const STEPS = ["나사 풀기", "덮개 열기", "회로 부품 넣기", "닫고 나사 조이기"];
const fresh = (): OpenState => ({ screws: [false, false, false, false], open: false, placed: [], closed: false });

/** 5단계 사물 열고 넣기: 나사 4개를 풀면 덮개가 열리고, 빈 칸에 회로 부품을 넣은 뒤 닫는다 */
export function ObjectOpen({ obj, onDone }: { obj: ObjectDef; onDone: () => void }) {
  const [st, setSt] = useState<OpenState>(fresh);
  const items = useMemo(() => itemsOf(obj), [obj]);
  const elec = items.filter((i) => i.kind === "elec");
  const fixed = items.filter((i) => i.kind === "fixed");
  const out = st.screws.filter(Boolean).length;
  const allOut = out === st.screws.length;
  const allIn = elec.every((i) => st.placed.includes(i.key));
  const step = st.closed ? 4 : allIn ? 3 : st.open ? 2 : allOut ? 1 : 0;

  useEffect(() => setSt(fresh()), [obj.id]);
  // 나사가 다 빠지면 덮개를 연다
  useEffect(() => {
    if (!allOut || st.open) return;
    const t = setTimeout(() => setSt((s) => ({ ...s, open: true })), 700);
    return () => clearTimeout(t);
  }, [allOut, st.open]);

  const screw = (i: number) => {
    if (st.closed || st.screws[i]) return;
    sfx.click();
    setSt((s) => ({ ...s, screws: s.screws.map((v, k) => v || k === i) }));
  };
  const place = (key: string) => {
    if (!st.open || st.closed || st.placed.includes(key)) return;
    sfx.ok();
    setSt((s) => ({ ...s, placed: [...s.placed, key] }));
  };
  const close = () => {
    sfx.ok();
    setSt((s) => ({ ...s, closed: true }));
    onDone();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <ol className="flex flex-wrap gap-1" aria-label="열고 넣는 순서">
          {STEPS.map((t, i) => (
            <li key={t} className={`flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-caption font-bold ${i === step ? "bg-accent-soft text-ink ring-1 ring-ink" : i < step ? "text-ink" : "text-ink-3"}`}>
              <span className={`num ${i === step ? "text-accent-ink" : ""}`}>{String(i + 1).padStart(2, "0")}</span>
              {t}
              {i < step && <span aria-label="끝남">✓</span>}
            </li>
          ))}
        </ol>
        <div className="relative h-[clamp(340px,36vw,500px)] overflow-hidden rounded-md border border-line-strong bg-surface-sunken">
          <ObjectOpen3D obj={obj} state={st} onScrew={screw} onSlot={place} />
          <span className="absolute left-3 top-3 rounded-sm bg-surface/90 px-2.5 py-1 text-caption font-bold text-ink-2">
            {step === 0 ? `나사를 눌러 돌려 뺍니다 (${out}/4)` : step === 1 ? "덮개를 들어 올리는 중" : step === 2 ? "노란 빈 칸을 눌러 부품을 넣습니다" : step === 3 ? "다 넣었습니다. 덮개를 닫습니다" : `${obj.name} 완성`}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-md border border-line bg-surface p-4">
          <p className="text-caption font-semibold text-ink-3">지금 할 일</p>
          <p className="mt-1 text-title font-bold">
            {step === 0 && "결합 나사 4개를 풉니다"}
            {step === 1 && "덮개를 들어 옆에 둡니다"}
            {step === 2 && "회로 부품을 빈 칸에 넣습니다"}
            {step === 3 && "덮개를 닫고 나사를 조입니다"}
            {step === 4 && "닫았습니다. 아래 마지막 확인으로 갑니다"}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {step === 0 && (
              <button type="button" className={btn.secondary} onClick={() => st.screws.forEach((_, i) => screw(i))}>
                나사 모두 풀기
              </button>
            )}
            {step === 3 && (
              <button type="button" className={btn.primary} onClick={close}>
                덮개 닫고 나사 조이기
              </button>
            )}
            {step === 4 && (
              <>
                <a href="#final" className={btn.primary}>
                  마지막 확인으로 ↓
                </a>
                <button type="button" className={btn.secondary} onClick={() => setSt(fresh())}>
                  처음부터 다시
                </button>
              </>
            )}
          </div>
        </div>

        <div>
          <p className="text-caption font-semibold text-ink-3">내가 넣을 회로 부품</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {elec.map((it) => {
              const done = st.placed.includes(it.key);
              const can = st.open && !st.closed && !done;
              return (
                <li key={it.key}>
                  <button
                    type="button"
                    disabled={!can}
                    onClick={() => place(it.key)}
                    className={`flex w-full items-center gap-3 rounded-sm border px-2.5 py-2 text-left transition ${done ? "border-ok bg-ok-soft" : can ? "border-ink bg-surface hover:bg-accent-soft" : "border-line bg-surface text-ink-3"}`}
                  >
                    <span className="num shrink-0 rounded-sm bg-accent px-1.5 text-[12px] font-bold text-ink ring-1 ring-ink">{String(it.no).padStart(2, "0")}</span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                      <PartIcon id={imgOf(it.part!, false)} size={32} />
                    </span>
                    <span className="flex-1 text-body font-bold">{it.name}</span>
                    <span className="text-caption font-bold">{done ? "넣음" : can ? "넣기" : "덮개를 열면"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-caption font-semibold text-ink-3">이미 들어 있는 부품 (회로와 따로)</p>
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
      </div>
    </div>
  );
}

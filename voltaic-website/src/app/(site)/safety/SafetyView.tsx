"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useRef, useState } from "react";
import { SCENARIOS } from "../../design/circuit";
import type { FIssue, FResult } from "../../design/freeCircuit";
import { PartIcon, ToneIcon, btn } from "../../design/kit";
import { Gauge } from "../../design/sections";
import { sfx } from "../../design/sound";
import Simulator from "../build/Simulator";
import { Glossed } from "../Glossary";
import { OBJECTS, XRAY_IDS, objectOf } from "../objects";
import { ObjectKit } from "../check/ObjectOpen";
import { progress, useProgress } from "../progress";
import { SubSection } from "../SubNav";
import { itemsOf } from "../objects";
import { ObjectSchematic } from "./ObjectSchematic";

const ObjectExplode3D = dynamic(() => import("./ObjectExplode3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">분해도 불러오는 중…</div>,
});

const VIEWS = [
  { id: "whole", label: "완성품" },
  { id: "explode", label: "분해도" },
  { id: "circuit", label: "회로도" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const ObjectStage3D = dynamic(() => import("./ObjectStage3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 불러오는 중…</div>,
});

/** 작업판 진단 → 위험한 실수 카드 */
const CODE_TO_SCENARIO: Record<string, string> = {
  short: "short",
  "led-burn": "no-resistor",
  "led-reverse-high": "led-reverse",
  "led-reverse": "led-reverse",
  "lamp-burn": "lamp-over",
  "lamp-bright": "lamp-over",
  "res-burn": "res-hot",
  "res-hot": "res-hot",
  "led-bright": "led-bright",
};

/** 제작 중 이런 경우에 발생합니다 */
const HOW_TO: Record<string, string> = {
  short: "+극과 -극이 부품 없이 전선으로 바로 닿을 때",
  "no-resistor": "LED 앞 저항을 빼먹었을 때",
  "led-reverse": "LED 긴 다리를 − 쪽에 꽂았을 때",
  "lamp-over": "3V 전구에 더 센 건전지를 이었을 때",
  "res-hot": "작은 저항에 큰 전류가 흐를 때",
  "led-bright": "LED 저항이 너무 작을 때",
};

type Caught = { scenario: string; issue: FIssue; at: number };

export default function SafetyView() {
  const prog = useProgress();
  const obj = objectOf(prog.object);
  const [active, setActive] = useState(false);
  const [caught, setCaught] = useState<Caught | null>(null);
  const lastBurnSource = useRef<string | null>(null);
  const [view, setView] = useState<View>("whole");
  const [labels, setLabels] = useState(true);
  const [xray, setXray] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const items = useMemo(() => itemsOf(obj), [obj]);
  const elecCount = obj.circuit.parts.length;
  const preset = useMemo(() => ({ id: obj.id, name: obj.name, circuit: obj.circuit }), [obj]);

  const onState = useCallback(
    (r: FResult, power: boolean) => {
      const on = power && obj.active(r);
      setActive(on);
      if (on) progress.objectRan();
    },
    [obj],
  );
  const onIssues = useCallback((issues: FIssue[], power: boolean) => {
    if (!power) return;
    const top = issues[0];
    let id = CODE_TO_SCENARIO[top.code];
    if (top.code === "burned") id = lastBurnSource.current ?? "no-resistor";
    if (!id) return;
    if (top.code !== "burned") lastBurnSource.current = id;
    progress.dangerTried(id);
    setCaught({ scenario: id, issue: top, at: Date.now() });
  }, []);

  const choose = (id: string) => {
    sfx.click();
    progress.setObject(id);
    setCaught(null);
    setActive(false);
    setFocus(null);
  };

  const sc = caught ? SCENARIOS.find((s) => s.id === caught.scenario) : null;
  const level = caught ? (caught.issue.level === "danger" ? 90 : 62) : 8;
  const list = SCENARIOS.filter((s) => HOW_TO[s.id]);

  return (
    <>
      <SubSection id="object" no={1} title="생활 제품 속 회로 구조 살펴보기" note="일상 제품을 선택해 어떤 전기 부품이 들어가고 어떻게 연결되는지 확인하십시오. 분해도와 회로도로 내부 구조를 비교할 수 있습니다.">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="segmented" role="group" aria-label="보기 방식">
                {VIEWS.map((vw) => (
                  <button key={vw.id} type="button" className="seg-btn" aria-pressed={view === vw.id} onClick={() => setView(vw.id)}>
                    {vw.label}
                  </button>
                ))}
              </div>
              {view === "explode" && (
                <label className="flex items-center gap-2 text-caption font-semibold text-ink-2">
                  <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} className="h-4 w-4 accent-ink" />
                  부품 이름 보기
                </label>
              )}
              {view === "whole" && XRAY_IDS.has(obj.id) && (
                <label className="flex items-center gap-2 text-caption font-semibold text-ink-2">
                  <input type="checkbox" checked={xray} onChange={(e) => setXray(e.target.checked)} className="h-4 w-4 accent-ink" />
                  투시 보기 (안쪽 회로)
                </label>
              )}
            </div>
            <div className="relative h-[clamp(320px,34vw,460px)] overflow-hidden rounded-md border border-line-strong bg-surface-sunken">
              {view === "whole" && <ObjectStage3D id={obj.id} on={active} xray={xray && XRAY_IDS.has(obj.id)} />}
              {view === "explode" && <ObjectExplode3D obj={obj} open labels={labels} focus={focus} />}
              {view === "circuit" && (
                <div className="blueprint h-full p-4">
                  <ObjectSchematic circuit={obj.circuit} />
                </div>
              )}
              <span className={`absolute left-3 top-3 rounded-sm px-2.5 py-1 text-caption font-bold ${active && view === "whole" ? "bg-ok text-ink" : "bg-surface/90 text-ink-2"}`}>
                {!prog.object ? "제품을 선택하면 여기에 표시됩니다" : view === "whole" ? `${obj.name} 완성품` : view === "explode" ? `${obj.name} 분해도` : `${obj.name} 회로도`}
              </span>
            </div>
            <div>
              <p className="flex items-baseline justify-between gap-3 text-caption font-semibold text-ink-3">
                <span>부품 살펴보기</span>
                <span>
                  <span className="mr-1 inline-block h-2.5 w-2.5 bg-accent ring-1 ring-ink" aria-hidden /> 직접 연결해 넣을 전기 부품 {elecCount}종 / <span className="mx-1 inline-block h-2.5 w-2.5 bg-surface-sunken ring-1 ring-line-strong" aria-hidden />
                  제품 기본 고정 부품
                </span>
              </p>
              <ol className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {items.map((it) => (
                  <li key={it.key}>
                    <button
                      type="button"
                      onClick={() => {
                        setFocus(focus === it.key ? null : it.key);
                        if (view !== "explode") setView("explode");
                      }}
                      aria-pressed={focus === it.key}
                      className={`flex w-full items-center gap-2 rounded-sm border px-2.5 py-2 text-left transition ${focus === it.key ? "border-ink bg-accent-soft" : "border-line bg-surface hover:border-ink-3"}`}
                    >
                      <span className={`num shrink-0 rounded-sm px-1.5 text-[12px] font-bold ${it.kind === "elec" ? "bg-accent text-ink ring-1 ring-ink" : "bg-surface-sunken text-ink-2 ring-1 ring-line-strong"}`}>{String(it.no).padStart(2, "0")}</span>
                      <span className="min-w-0">
                        <span className="block text-body font-bold">{it.name}</span>
                        <span className="block text-caption text-ink-3">{it.note}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {OBJECTS.map((o) => (
                <li key={o.id}>
                  <button onClick={() => choose(o.id)} aria-pressed={o.id === prog.object} className={`flex h-full w-full flex-col gap-1 rounded-md border-2 px-3 py-3 text-left transition ${o.id === prog.object ? "border-primary bg-primary-soft" : "border-line bg-surface hover:border-primary-hover"}`}>
                    <span className={`text-lead font-bold ${o.id === prog.object ? "text-primary" : "text-ink"}`}>{o.name}</span>
                    <span className="text-caption text-ink-3">전기 부품 {o.circuit.parts.length}종</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="rounded-md border border-line bg-surface p-4">
              <p className="text-title font-bold">{obj.name}</p>
              <p className="mt-1 text-body text-ink-2">{obj.line}</p>
              <p className="mt-3 text-caption font-semibold text-ink-3">필요한 전기 부품</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {obj.inside.map((n) => (
                  <li key={n} className="rounded-sm bg-surface-sunken px-2 py-1 text-caption font-semibold text-ink-2 ring-1 ring-line">
                    {n}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={btn.secondary} onClick={() => setView("explode")}>
                  분해도 보기
                </button>
                <button type="button" className={btn.secondary} onClick={() => setView("circuit")}>
                  회로도 보기
                </button>
              </div>
            </div>
          </div>
        </div>
      </SubSection>

      <SubSection id="open" no={2} title={`${obj.name} 커버 분리`} note="제품을 눕혀 결합 나사를 돌려 빼고 외피 커버를 분리합니다. 제품을 자르거나 단면으로 보지 않습니다.">
        <ObjectKit obj={obj} mode="open" />
      </SubSection>

      <SubSection id="board" no={3} title={`${obj.name} 회로 직접 연결`} note="부품만 놓인 작업판에서 이 제품의 회로를 전선으로 직접 연결하고 동작을 확인합니다. 위험한 연결이 생기면 아래 회로 점검 결과에 원인과 위험도가 표시됩니다.">
        <div className="mb-6 flex items-center gap-4 border border-line bg-surface p-3">
          <div className="relative h-[160px] w-[220px] shrink-0 overflow-hidden border border-line bg-surface-sunken">
            <ObjectStage3D id={obj.id} on={active} />
          </div>
          <div>
            <p className="text-title font-bold">{obj.name}</p>
            <p className="mt-1 text-body text-ink-2">{obj.line}</p>
            <p className={`mt-2 inline-block px-2 py-0.5 text-caption font-bold ${active ? "bg-ok text-ink" : "bg-surface-sunken text-ink-2"}`}>{active ? `${obj.name} 동작 중` : "회로를 연결하고 PB1 실행 버튼을 누르면 제품이 동작합니다"}</p>
          </div>
        </div>
        <Simulator preset={preset} persist={false} onIssues={onIssues} onState={onState} />
      </SubSection>

      <SubSection id="mistakes" no={4} title="회로 점검 결과" note="작업판에서 위험한 연결이 생기면 원인, 위험도, 안전한 방법이 여기에 표시됩니다.">
        <div id="danger-now" className="scroll-mt-32">
          {caught && sc ? (
            <div key={caught.at} className="v-strip-in overflow-hidden rounded-md border-2 border-danger bg-surface">
              <div className={`flex flex-wrap items-center gap-3 px-5 py-4 ${caught.issue.level === "danger" ? "bg-danger-soft" : "bg-warn-soft"}`}>
                <ToneIcon tone={caught.issue.level === "danger" ? "danger" : "warn"} size={28} />
                <div className="min-w-0 flex-1">
                  <p className={`text-caption font-bold ${caught.issue.level === "danger" ? "text-danger-ink" : "text-warn-ink"}`}>작업판에서 찾은 위험</p>
                  <p className="text-[22px] font-extrabold tracking-[-0.02em]">{sc.title}</p>
                </div>
                <span className={`rounded-sm px-3 py-1 text-body font-bold ${caught.issue.level === "danger" ? "bg-danger text-ink" : "bg-warn text-ink"}`}>{caught.issue.level === "danger" ? "위험" : "주의"}</span>
              </div>
              <div className="grid gap-6 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div>
                  <p className="text-caption font-bold text-ink-3">얼마나 위험했습니까</p>
                  <div className="mt-3 max-w-[460px]">
                    <Gauge level={level} />
                  </div>
                  <p className="mt-3 text-body text-ink">
                    <Glossed text={caught.issue.why} />
                  </p>
                </div>
                <dl className="flex flex-col gap-3 text-body">
                  <div>
                    <dt className="text-caption font-bold text-ink-3">왜 위험했습니까</dt>
                    <dd className="mt-0.5 text-ink">
                      <Glossed text={caught.issue.title + " " + sc.how + "면 생기는 일입니다."} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-caption font-bold text-ink-3">실제였다면</dt>
                    <dd className="mt-0.5 font-semibold text-danger-ink">{sc.real}</dd>
                  </div>
                  <div>
                    <dt className="text-caption font-bold text-ink-3">안전하게 하려면</dt>
                    <dd className="mt-0.5 font-semibold text-ok-ink">{sc.fix}</dd>
                  </div>
                </dl>
              </div>
            </div>
          ) : (
            <div className="rounded-md border-2 border-dashed border-line-strong bg-surface px-5 py-8 text-center">
              <p className="text-lead font-bold">위험한 연결이 없습니다</p>
              <p className="mt-1 text-body text-ink-2">작업판 회로가 안전합니다. 아래는 제작 중 자주 발생하는 위험입니다.</p>
            </div>
          )}
        </div>

        <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => {
            const tried = prog.dangers.includes(s.id);
            return (
              <li key={s.id} className={`flex gap-3 rounded-md border bg-surface p-4 ${caught?.scenario === s.id ? "border-danger" : "border-line"}`}>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                  <PartIcon id={s.part} size={40} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-body font-bold">
                    {s.title}
                    {tried && <span className="rounded-sm bg-ok-soft px-1.5 text-[11px] font-bold text-ok-ink">확인함</span>}
                  </p>
                  <p className="mt-0.5 text-caption text-ink-2">
                    {HOW_TO[s.id]}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-body font-semibold text-danger-ink">주의: 가정용 220V 전기는 직접 만지지 않습니다.</p>
      </SubSection>

      <SubSection id="insert" no={5} title={`${obj.name} 하우징에 회로 넣기`} note="분리한 하우징 안에 회로 부품을 제자리에 배치하고 전선을 연결합니다. 제품 기본 고정 부품은 이미 제자리에 있습니다.">
        <ObjectKit obj={obj} mode="insert" />
      </SubSection>
    </>
  );
}



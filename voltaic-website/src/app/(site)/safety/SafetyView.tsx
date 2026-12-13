"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { FCircuit, FIssue, FResult } from "../../design/freeCircuit";
import { btn } from "../../design/kit";
import { sfx } from "../../design/sound";
import Simulator from "../build/Simulator";
import { OBJECTS, XRAY_IDS, objectOf } from "../objects";
import { ObjectKit } from "../check/ObjectOpen";
import { progress, useProgress } from "../progress";
import { SubSection, met } from "../SubNav";
import { StepWizard, loadStep, saveStep } from "../StepWizard";
import { SAFETY_STEPS } from "./steps";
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


/** 작업판 회로가 목표 회로의 전선을 모두 갖췄는지 (전선 방향은 따지지 않는다) */
function wiredAll(target: FCircuit, now: FCircuit) {
  const key = (w: FCircuit["wires"][number]) => [`${w.a.p}.${w.a.t}`, `${w.b.p}.${w.b.t}`].sort().join("-");
  const have = new Set(now.wires.map(key));
  return target.wires.every((w) => have.has(key(w)));
}

export default function SafetyView() {
  const prog = useProgress();
  const obj = objectOf(prog.object);
  const lastBurnSource = useRef<string | null>(null);
  const [view, setView] = useState<View>("whole");
  const [labels, setLabels] = useState(true);
  const [xray, setXray] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  // 한 번에 한 단계만 보인다. 주소에 #구역이 있으면 그 단계부터
  // 이 브라우저에서 하던 단계를 기억해 두었다가 다시 들어오면 그 단계부터 보인다
  const [step, setStepRaw] = useState(0);
  const setStep = useCallback((i: number) => {
    setStepRaw(i);
    saveStep("safety", i);
  }, []);
  useEffect(() => {
    const h = SAFETY_STEPS.findIndex((t) => t.id === location.hash.slice(1));
    const i = h > 0 ? h : loadStep("safety", SAFETY_STEPS.length - 1);
    // 잠긴 단계는 건너뛰고 열린 마지막 단계까지만
    let k = 0;
    while (k < i && met(SAFETY_STEPS[k + 1].need, progress.get())) k++;
    setStepRaw(k);
  }, []);
  const items = useMemo(() => itemsOf(obj), [obj]);
  const elecCount = obj.circuit.parts.length;
  const preset = useMemo(() => ({ id: obj.id, name: obj.name, circuit: obj.circuit }), [obj]);

  // 전선 배선하기: 제품 회로의 전선을 모두 이으면 다음 단계가 열린다
  // 전선 배선하기: 제품 회로의 전선을 모두 잇고 스위치를 눌러 한 번 동작하면 확인된 것으로 보고 다음 단계로 넘어간다.
  // 누름 버튼처럼 계속 누르고 있어야 하는 스위치도 한 번 동작하면 손을 떼도 된다
  const [worked, setWorked] = useState(false);
  const onState = useCallback(
    (r: FResult, power: boolean, circuit: FCircuit) => {
      if (power && obj.active(r) && wiredAll(obj.circuit, circuit)) {
        progress.wiredDone();
        setWorked(true);
      }
    },
    [obj],
  );
  useEffect(() => {
    if (!worked || step !== 1) return;
    sfx.ok();
    const t = window.setTimeout(() => {
      setWorked(false);
      setStep(2);
      window.scrollTo({ top: 0 });
    }, 1600);
    return () => window.clearTimeout(t);
  }, [worked, step, setStep]);
  const onIssues = useCallback((issues: FIssue[], power: boolean) => {
    if (!power) return;
    const top = issues[0];
    let id = CODE_TO_SCENARIO[top.code];
    if (top.code === "burned") id = lastBurnSource.current ?? "no-resistor";
    if (!id) return;
    if (top.code !== "burned") lastBurnSource.current = id;
    progress.dangerTried(id);
  }, []);

  const choose = (id: string) => {
    sfx.click();
    progress.setObject(id);
    setFocus(null);
  };


  return (
    <StepWizard steps={SAFETY_STEPS} step={step} onStep={setStep} finish={{ href: "/check", label: "5단계 덮개 결합과 동작 확인으로" }}>
      {step === 0 && (
        <SubSection compact id="object" title="제품 선택" note="일상 제품을 선택해 어떤 전기 부품이 들어가고 어떻게 연결되는지 확인하십시오. 분해도와 회로도로 내부 구조를 비교할 수 있습니다.">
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
                {view === "whole" && <ObjectStage3D id={obj.id} on={false} xray={xray && XRAY_IDS.has(obj.id)} />}
                {view === "explode" && <ObjectExplode3D obj={obj} open labels={labels} focus={focus} />}
                {view === "circuit" && (
                  <div className="blueprint h-full p-4">
                    <ObjectSchematic circuit={obj.circuit} />
                  </div>
                )}
                <span className={`absolute left-3 top-3 rounded-sm px-2.5 py-1 text-caption font-bold bg-surface/90 text-ink-2`}>
                  {!prog.object ? "제품을 선택하면 여기에 표시됩니다" : view === "whole" ? `${obj.name} 완성품` : view === "explode" ? `${obj.name} 분해도` : `${obj.name} 회로도`}
                </span>
              </div>
              <div>
                <p className="flex items-baseline justify-between gap-3 text-caption font-semibold text-ink-3">
                  <span>부품 살펴보기</span>
                  <span>
                    <span className="mr-1 inline-block h-2.5 w-2.5 bg-accent ring-1 ring-ink" aria-hidden /> 직접 연결해 넣을 전기 부품 {elecCount}종 /{" "}
                    <span className="mx-1 inline-block h-2.5 w-2.5 bg-surface-sunken ring-1 ring-line-strong" aria-hidden />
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
                        <span className={`num shrink-0 rounded-sm px-1.5 text-[12px] font-bold ${it.kind === "elec" ? "bg-accent text-ink ring-1 ring-ink" : "bg-surface-sunken text-ink-2 ring-1 ring-line-strong"}`}>
                          {String(it.no).padStart(2, "0")}
                        </span>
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
                    <button
                      onClick={() => choose(o.id)}
                      aria-pressed={o.id === prog.object}
                      className={`flex h-full w-full flex-col gap-1 rounded-md border-2 px-3 py-3 text-left transition ${o.id === prog.object ? "border-primary bg-primary-soft" : "border-line bg-surface hover:border-primary-hover"}`}
                    >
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
                <button
                  type="button"
                  className={`${prog.object ? btn.primary : btn.disabled} mt-3 w-full`}
                  disabled={!prog.object}
                  onClick={() => {
                    sfx.click();
                    setStep(1);
                    window.scrollTo({ top: 0 });
                  }}
                >
                  {prog.object ? `이 제품으로 다음 단계: 전선 배선하기 →` : "제품을 먼저 선택하십시오"}
                </button>
              </div>
            </div>
          </div>
        </SubSection>
      )}
      {step === 1 && (
        <SubSection compact id="wiring" title={`${obj.name} 전선 배선하기`} note="작업판에서 단자를 눌러 제품 회로의 전선을 순서대로 직접 연결한 뒤, PB1과 제품 스위치를 눌러 동작을 확인하십시오. 동작이 확인되면 다음 단계로 바로 넘어갑니다.">
          <Simulator preset={preset} persist={false} onIssues={onIssues} onState={onState} lean onNext={() => (sfx.click(), setWorked(false), setStep(2), window.scrollTo({ top: 0 }))} />
          <div className="mt-4">
            {worked ? (
              <p className="rounded-md border-2 border-ok bg-ok-soft px-4 py-3 text-body font-bold text-ink">동작을 확인했습니다. 다음 단계로 넘어갑니다.</p>
            ) : prog.wired ? (
              <BigNext onClick={() => setStep(2)}>다음 단계: 커버 분리와 부품 넣기 →</BigNext>
            ) : (
              <p className="rounded-md border border-dashed border-line-strong px-4 py-3 text-body font-semibold text-ink-2">전선을 모두 연결하고 스위치를 눌러 제품이 동작하면 다음 단계로 넘어갑니다.</p>
            )}
          </div>
        </SubSection>
      )}
      {step === 2 && (
        <SubSection compact id="open" title={`${obj.name} 커버 분리와 부품 넣기`} note="결합 나사를 풀어 커버를 분리한 뒤, 앞쪽 트레이의 전기 부품을 끌어다 제품 안 같은 번호 자리에 넣으십시오. 제자리에 가까이 가져가면 자석처럼 붙습니다.">
          <ObjectKit
            obj={obj}
            mode="open"
            next={
              <Link href="/check" className={`${btn.primary} w-full`} onClick={() => sfx.click()}>
                다음: 5단계 덮개 결합과 동작 확인 →
              </Link>
            }
          />
        </SubSection>
      )}
    </StepWizard>
  );
}

/** 제품 선택 버튼과 같은 크기의 큰 다음 단계 버튼 */
function BigNext({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={`${btn.primary} w-full`}
      onClick={() => {
        sfx.click();
        onClick();
        window.scrollTo({ top: 0 });
      }}
    >
      {children}
    </button>
  );
}

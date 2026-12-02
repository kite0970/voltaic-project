"use client";

import Link from "next/link";
import { useCallback } from "react";
import { wirePoints, termPos, type FCircuit } from "../../design/freeCircuit";
import { PartIcon, PartImg, btn, imgOf, v } from "../../design/kit";
import { PrintBuild } from "../../design/sections";
import { sfx } from "../../design/sound";
import { CHECK_ITEMS } from "../flow";
import { objectOf } from "../objects";
import { Cart } from "../parts/Cart";
import { progress, useProgress } from "../progress";
import { SubSection } from "../SubNav";

/** 실물 배선도: 고른 사물의 회로를 실제 부품 그림과 직각 전선으로. 인쇄해서 옆에 두고 만든다. */
function WiringSheet({ circuit }: { circuit: FCircuit }) {
  const xs = circuit.parts.map((p) => p.x);
  const ys = circuit.parts.map((p) => p.y);
  const x0 = Math.min(...xs) - 110;
  const y0 = Math.min(...ys) - 100;
  const w = Math.max(...xs) - x0 + 110;
  const h = Math.max(...ys) - y0 + 100;
  const plus = new Set(circuit.wires.filter((wi) => (wi.a.p.startsWith("BT") && wi.a.t === "b") || (wi.b.p.startsWith("BT") && wi.b.t === "b")).map((wi) => wi.id));
  return (
    <svg viewBox={`${x0} ${y0} ${w} ${h}`} className="h-auto w-full" role="img" aria-label="실물 배선도">
      {circuit.wires.map((wi) => {
        const pts = wirePoints(circuit, wi);
        return <polyline key={wi.id} points={pts.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={plus.has(wi.id) ? v("kec-dc-plus") : v("kec-dc-minus")} strokeWidth={3.5} strokeLinejoin="round" />;
      })}
      {circuit.parts.map((p) => (
        <g key={p.id}>
          <g transform={`rotate(${p.type === "led" || p.type === "lamp" ? 0 : p.rot} ${p.x} ${p.y})`}>
            <PartImg id={imgOf(p, false)} cx={p.x} cy={p.y} size={p.type === "resistor" ? 92 : 76} />
          </g>
          {(["a", "b"] as const).map((t) => {
            const tp = termPos(p, t);
            return <circle key={t} cx={tp.x} cy={tp.y} r={6} fill="#fff" stroke={v("ink-2")} strokeWidth={2} />;
          })}
          <text x={p.x} y={p.y - 50} textAnchor="middle" fontSize={15} fontWeight={700} fill={v("ink")}>
            {p.id}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function CheckView() {
  const done = useCallback(() => progress.assemblyDone(), []);
  const p = useProgress();
  const obj = objectOf(p.object);
  const answered = CHECK_ITEMS.filter((c) => p.answers[c.id]).length;
  const allO = CHECK_ITEMS.every((c) => p.answers[c.id] === "o");
  const anyX = CHECK_ITEMS.some((c) => p.answers[c.id] === "x");
  const print = () => {
    document.documentElement.dataset.print = "sheet";
    window.print();
    delete document.documentElement.dataset.print;
  };

  return (
    <>
      <SubSection
        id="follow"
        no={1}
        title="예제 따라 끼우기"
        note="3D 프린터로 뽑은 PLA 받침판에 부품을 끼우는 순서예요. 한 단계씩 넘기며 어디에 무엇을 끼우는지 보고, 마지막 단계에서 잘못 끼웠을 때 받침판에서 무슨 일이 생기는지 확인해요."
      >
        <div className="-mt-6">
          <PrintBuild real onDone={done} finalHint="실수를 넣어 보고 위험한지 확인해요. 통과하면 실제로 끼워도 좋아요." />
        </div>
      </SubSection>

      <SubSection id="final" no={2} title={`마지막 확인 · ${obj.name}`} note="안전 실습에서 고른 사물을 실제로 만들 때 꼭 보는 곳만 모았어요. 배선도는 인쇄해서 옆에 두고 만들어요.">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="text-body font-bold">실물 배선도 · {obj.name}</span>
              <button onClick={print} className={btn.secondary}>
                배선도·점검표 인쇄
              </button>
            </div>
            <div className="blueprint p-3">
              <WiringSheet circuit={obj.circuit} />
            </div>
            <p className="border-t border-line px-4 py-2 text-caption text-ink-3">빨강 선은 건전지 + 에서, 검정 선은 − 로 돌아오는 선이에요.</p>
          </div>
          <ul className="flex flex-col gap-2">
            {obj.final.map((f) => (
              <li key={f.part} className="flex items-center gap-4 rounded-md border border-line bg-surface p-3">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                  <PartIcon id={f.img} size={56} />
                </span>
                <span>
                  <span className="block text-caption font-semibold text-ink-3">{f.part}</span>
                  <span className="block text-lead font-bold">{f.check}</span>
                </span>
              </li>
            ))}
            <li className="text-caption text-ink-3">
              다른 사물로 바꾸려면{" "}
              <Link href="/safety#object" className="font-semibold text-primary hover:underline">
                안전 실습 · 사물 고르기
              </Link>
            </li>
          </ul>
        </div>
      </SubSection>

      <SubSection id="ready" no={3} title="만들기 직전 점검표" note="하나씩 확인하고 O 또는 X를 눌러요. 모두 O여야 장바구니로 넘어갈 수 있어요.">
        <div id="sheet-print" className="max-w-[860px]">
          <p className="mb-3 hidden text-title font-bold print:block">{obj.name} · 만들기 직전 점검표</p>
          <ol className="flex flex-col gap-3">
            {CHECK_ITEMS.map((c, i) => {
              const a = p.answers[c.id];
              return (
                <li
                  key={c.id}
                  className={`flex min-h-[84px] items-center gap-4 rounded-md border-2 px-5 transition-colors ${
                    a === "o" ? "border-ok bg-ok-soft" : a === "x" ? "border-danger bg-danger-soft" : "border-danger/40 bg-danger/10"
                  }`}
                >
                  <span className="num w-8 text-[22px] font-extrabold text-ink-3">{i + 1}</span>
                  <span className="flex-1 text-[20px] font-bold leading-7">{c.t}</span>
                  <span className="flex gap-2" role="radiogroup" aria-label={c.t}>
                    {(["o", "x"] as const).map((v2) => (
                      <button
                        key={v2}
                        role="radio"
                        aria-checked={a === v2}
                        onClick={() => {
                          if (v2 === "o") sfx.ok();
                          else sfx.warn();
                          progress.answer(c.id, v2);
                        }}
                        className={`flex h-14 w-14 items-center justify-center rounded-md border-2 text-[26px] font-extrabold transition ${
                          a === v2 ? (v2 === "o" ? "border-ok bg-ok text-white" : "border-danger bg-danger text-white") : "border-line-strong bg-surface text-ink-3 hover:border-ink-3"
                        }`}
                      >
                        {v2 === "o" ? "O" : "X"}
                      </button>
                    ))}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 flex flex-wrap items-center gap-3 print:hidden">
            {allO ? (
              <a href="#cart" className={btn.primary}>
                모두 O · 장바구니로 ↓
              </a>
            ) : (
              <button className={btn.disabled} disabled>
                {anyX ? "X인 항목을 고친 뒤 O를 눌러요" : `${CHECK_ITEMS.length - answered}개 남았어요`}
              </button>
            )}
          </div>
          <div className="mt-6 hidden print:block">
            <WiringSheet circuit={obj.circuit} />
          </div>
        </div>
      </SubSection>

      <SubSection id="cart" no={4} title="장바구니" note={`${obj.name}에 쓴 부품을 그대로 담았어요. 살 것을 골라 쇼핑몰에서 찾아요.`}>
        {allO ? (
          <Cart circuit={obj.circuit} title={obj.name} />
        ) : (
          <div className="rounded-md border-2 border-dashed border-line-strong bg-surface px-5 py-8 text-center">
            <p className="text-lead font-bold">점검표를 모두 O로 채우면 열려요</p>
            <a href="#ready" className={`${btn.secondary} mt-3`}>
              점검표로 ↑
            </a>
          </div>
        )}
      </SubSection>
    </>
  );
}

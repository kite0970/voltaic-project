"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { wirePoints, termPos, type FCircuit } from "../../design/freeCircuit";
import { PartIcon, PartImg, btn, imgOf, v } from "../../design/kit";
import { sfx } from "../../design/sound";
import { CHECK_ITEMS } from "../flow";
import { objectOf } from "../objects";
import { Cart } from "../parts/Cart";
import { progress, useProgress } from "../progress";
import { SubSection } from "../SubNav";
import { ObjectKit } from "./ObjectOpen";

const ObjectStage3D = dynamic(() => import("../safety/ObjectStage3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 불러오는 중…</div>,
});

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
  const p = useProgress();
  const [powered, setPowered] = useState(false);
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
      <SubSection id="follow" no={1} title={`${obj.name} 배선 정리와 덮개 결합`} note="분리한 하우징에 회로와 배선을 넣고 덮개를 닫습니다. 전선을 먼저 정리해 덮개에 끼이지 않게 한 뒤 나사를 하나씩 조입니다.">
        <ObjectKit obj={obj} mode="close" />
      </SubSection>

      <SubSection id="final" no={2} title={`${obj.name} 실물 배선 확인`} note="실제로 제작할 때 반드시 확인할 곳만 모았습니다. 배선도는 인쇄해 옆에 두고 작업합니다.">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="text-body font-bold">{obj.name} 실물 배선도</span>
              <button onClick={print} className={btn.secondary}>
                배선도, 점검표 인쇄
              </button>
            </div>
            <div className="blueprint p-3">
              <WiringSheet circuit={obj.circuit} />
            </div>
            <p className="border-t border-line px-4 py-2 text-caption text-ink-3">빨강 선은 건전지 +극에서 나가는 선, 검정 선은 -극으로 돌아오는 선입니다.</p>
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
              다른 제품으로 바꾸려면{" "}
              <Link href="/safety#object" className="font-semibold text-primary hover:underline">
                4단계 제품 선택
              </Link>
              으로 돌아갑니다.
            </li>
          </ul>
        </div>
      </SubSection>

      <SubSection id="ready" no={3} title="전원 투입 전 최종 점검" note="항목을 하나씩 확인하고 O 또는 X를 누르십시오. 모두 O이면 전원을 투입해 동작을 확인하고 장바구니로 넘어갈 수 있습니다.">
        <div id="sheet-print" className="max-w-[860px]">
          <p className="mb-3 hidden text-title font-bold print:block">{obj.name} 전원 투입 전 점검표</p>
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
                          a === v2 ? (v2 === "o" ? "border-ok bg-ok text-ink" : "border-danger bg-danger text-ink") : "border-line-strong bg-surface text-ink-3 hover:border-ink-3"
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
              <>
                <button type="button" className={btn.primary} onClick={() => (sfx.ok(), setPowered(true))} disabled={powered}>
                  {powered ? "전원 투입 완료" : "전원 투입"}
                </button>
                <a href="#cart" className={btn.secondary}>
                  장바구니로 ↓
                </a>
              </>
            ) : (
              <button className={btn.disabled} disabled>
                {anyX ? "X인 항목을 고친 뒤 O를 누르십시오" : `${CHECK_ITEMS.length - answered}개 남았습니다`}
              </button>
            )}
          </div>
          {allO && powered && (
            <div className="mt-4 flex items-center gap-4 rounded-md border border-ok bg-ok-soft p-3 print:hidden">
              <div className="relative h-[180px] w-[260px] shrink-0 overflow-hidden rounded-sm border border-line bg-surface-sunken">
                <ObjectStage3D id={obj.id} on />
              </div>
              <div>
                <p className="text-title font-bold">{obj.name} 동작 확인</p>
                <p className="mt-1 text-body text-ink-2">{obj.line}</p>
                <p className="mt-2 text-caption font-semibold text-ok-ink">처음에는 1초만 켜고 부품의 열을 확인하십시오.</p>
              </div>
            </div>
          )}
          <div className="mt-6 hidden print:block">
            <WiringSheet circuit={obj.circuit} />
          </div>
        </div>
      </SubSection>

      <SubSection id="cart" no={4} title="장바구니" note={`${obj.name}에 쓴 부품을 그대로 담았습니다. 구입할 부품을 골라 쇼핑몰에서 찾으십시오.`}>
        {allO ? (
          <Cart circuit={obj.circuit} title={obj.name} />
        ) : (
          <div className="rounded-md border-2 border-dashed border-line-strong bg-surface px-5 py-8 text-center">
            <p className="text-lead font-bold">점검표를 모두 O로 채우면 열립니다.</p>
            <a href="#ready" className={`${btn.secondary} mt-3`}>
              점검표로 ↑
            </a>
          </div>
        )}
      </SubSection>
    </>
  );
}

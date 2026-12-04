"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { ExamParts, btn } from "../../design/kit";
import { SubSection } from "../SubNav";
import { PinPopup } from "./PinPopup";
import { SOCKETS, type Socket } from "./pins";

const PROBLEMS = Array.from({ length: 18 }, (_, i) => String(i + 1).padStart(2, "0"));
const DRAWINGS = [
  { src: "/exam/sequence_01.png", title: "시퀀스 제어회로도", page: "7쪽" },
  { src: "/exam/internal_wiring.png", title: "기구 내부 결선도 / 소켓 구성도", page: "9쪽" },
];

export default function ExamView() {
  const [no] = useState("01");
  const [pin, setPin] = useState<Socket | null>(null);
  const [zoom, setZoom] = useState<(typeof DRAWINGS)[number] | null>(null);
  return (
    <>
      <SubSection id="run" no={1} title={`공개문제 ${no}번 / 회로 돌려 보기`} note="가상 시험판을 조작하면 회로도에서 전기가 흐르는 줄만 번개로 보입니다. 누른 것과 붙은 것은 아래 동작 기록에 순서대로 남습니다.">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-caption font-semibold text-ink-3">공개문제</span>
          {PROBLEMS.map((p) => {
            const ready = p === "01";
            return (
              <button
                key={p}
                disabled={!ready}
                aria-current={p === no ? "true" : undefined}
                title={ready ? `공개문제 ${p}번` : "준비 중입니다"}
                className={`num h-8 w-10 rounded-sm border text-caption font-semibold ${p === no ? "border-primary bg-primary text-white" : ready ? "border-line-strong bg-surface text-ink-2 hover:border-primary-hover" : "border-line bg-surface-sunken text-ink-disabled"}`}
              >
                {p}
              </button>
            );
          })}
          <span className="ml-1 text-caption text-ink-3">02~18번은 같은 화면으로 준비 중입니다</span>
        </div>
        <ExamParts timeline />
      </SubSection>

      <SubSection id="drawings" no={2} title="원본 도면" note="시험지에 실린 도면 그대로입니다. 위에서 돌려 본 회로와 나란히 놓고 읽어 보십시오. 누르면 크게 볼 수 있습니다.">
        <div className="grid gap-4 lg:grid-cols-2">
          {DRAWINGS.map((d) => (
            <figure key={d.src} className="overflow-hidden rounded-md border border-line-strong bg-surface">
              <figcaption className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <span className="text-body font-bold">{d.title}</span>
                <span className="text-caption text-ink-3">공개문제 01번 / {d.page}</span>
              </figcaption>
              <button onClick={() => setZoom(d)} className="block w-full bg-white p-3" aria-label={`${d.title} 크게 보기`}>
                <img src={d.src} alt={`전기기능사 공개문제 01번 ${d.title}`} className="mx-auto max-h-[460px] w-auto" />
              </button>
            </figure>
          ))}
        </div>
        <a href="/exam/exam-01-18.pdf" target="_blank" rel="noopener" className={`${btn.secondary} mt-4`}>
          공개문제 01~18번 전체 PDF 열기 (7MB)
        </a>
      </SubSection>

      <SubSection id="pins" no={3} title="소켓 핀 번호" note="시험장에서 가장 많이 틀리는 곳이 핀 번호입니다. 기구를 누르면 소켓 그림과 핀마다 무엇을 잇는지 보여 줍니다.">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SOCKETS.map((s) => (
            <li key={s.id}>
              <button onClick={() => setPin(s)} className="flex w-full items-center gap-4 rounded-md border border-line bg-surface p-4 text-left transition hover:border-primary-hover">
                <span className="num flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-line-strong bg-surface-sunken text-body font-extrabold">{s.code}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lead font-bold">{s.name}</span>
                  <span className="block text-caption text-ink-3">{s.pins}핀 소켓 / 핀 번호 보기</span>
                </span>
                <span className="text-primary">→</span>
              </button>
            </li>
          ))}
        </ul>
      </SubSection>

      {pin && <PinPopup s={pin} onClose={() => setPin(null)} />}
      {zoom && (
        <div role="dialog" aria-modal="true" aria-label={zoom.title} className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4" onClick={() => setZoom(null)}>
          <img src={zoom.src} alt={zoom.title} className="max-h-[92vh] max-w-full rounded-md bg-white p-2" />
        </div>
      )}
    </>
  );
}

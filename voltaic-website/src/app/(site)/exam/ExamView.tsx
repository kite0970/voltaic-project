"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { asset } from "@/lib/asset";
import { btn } from "../../design/kit";
import { SubSection } from "../SubNav";
import { PinPopup } from "./PinPopup";
import { SOCKETS, type Socket } from "./pins";

type FocusId = "wiring" | "parts" | "reason";

type FocusSection = {
  id: FocusId;
  title: string;
  items: [string, string][];
  boxes: { x: number; y: number; w: number; h: number; label: string }[];
};

const FOCUS_SECTIONS: FocusSection[] = [
  {
    id: "wiring",
    title: "도면의 배선 구조",
    items: [
      [
        "주회로(굵은 선):",
        "3상 전원(R, S, T)에서 배선용 차단기(MCCB), 과전류 계전기(EOCR), 전자접촉기(MC1, MC2) 주접점을 거쳐 펌프 모터(M1, M2)로 이어지며 큰 동력 전류를 공급합니다.",
      ],
      [
        "제어회로(가는 선):",
        "R상과 T상에서 퓨즈(F1, F2)와 EOCR 보호 접점을 지난 뒤, 셀렉터 스위치(SS)로 자동과 수동 경로를 나누어 릴레이(X), 타이머(T), 플리커 릴레이(FR), 전자접촉기 코일을 제어합니다.",
      ],
    ],
    boxes: [
      { x: 4, y: 18, w: 25, h: 51, label: "주회로 (동력선)" },
      { x: 29, y: 18, w: 64, h: 53, label: "제어회로 (시퀀스)" },
    ],
  },
  {
    id: "parts",
    title: "주요 부품 역할",
    items: [
      ["MCCB, EOCR:", "MCCB는 단락 전류를 차단하고, EOCR은 모터 과부하 전류를 감지해 트립합니다."],
      ["SS (셀렉터 스위치):", "자동(FLS 수위 제어)과 수동(PB1, PB2 제어)을 전환합니다."],
      ["FLS (플로트리스 스위치):", "물탱크 전극봉으로 수위를 감지해 자동 운전 신호를 보냅니다."],
      ["X, T, FR:", "X는 자기유지 릴레이, T는 3초 지연 기동 타이머, FR은 과부하 시 경광등과 부저를 점멸시키는 플리커 릴레이입니다."],
    ],
    boxes: [
      { x: 4.5, y: 24, w: 10.5, h: 16, label: "MCCB, EOCR" },
      { x: 59, y: 25, w: 10, h: 24, label: "SS, FLS" },
      { x: 36, y: 58, w: 32, h: 9, label: "FR, X, T" },
    ],
  },
  {
    id: "reason",
    title: "이렇게 연결하는 이유",
    items: [
      ["안전 우선(EOCR b접점):", "제어회로 맨 앞에 EOCR b접점을 직렬로 두어, 과전류가 생기면 즉시 모든 제어 전원을 끊고 모터를 보호합니다."],
      ["경보 분리(EOCR a접점과 FR):", "트립 시 b접점이 열리고 a접점이 닫히면서 플리커 릴레이(FR)가 동작해 작업자에게 이상을 알립니다."],
      ["자기유지와 지연 기동:", "PB1에서 손을 떼도 X 접점으로 전원이 유지되며, 타이머(T)로 순서대로 기동해 돌입 전류를 줄입니다."],
    ],
    boxes: [
      { x: 34, y: 20, w: 7, h: 7, label: "EOCR 보호" },
      { x: 64.5, y: 41, w: 8.5, h: 17, label: "자기유지, T" },
      { x: 41.5, y: 52, w: 9.5, h: 15, label: "FR 경보" },
    ],
  },
];

export default function ExamView() {
  const [focus, setFocus] = useState<FocusId | null>(null);
  const [pin, setPin] = useState<Socket | null>(null);
  const [zoom, setZoom] = useState(false);

  const activeBoxes = focus ? (FOCUS_SECTIONS.find((s) => s.id === focus)?.boxes ?? []) : [];

  return (
    <>
      <SubSection
        id="drawings"
        no={1}
        title="시퀀스 제어회로도 읽기"
        note="아래 해설 제목을 누르면 도면에서 해당 부분이 노란색으로 표시됩니다. 다시 누르면 표시가 사라집니다."
      >
        <figure className="overflow-hidden rounded-md border border-line-strong bg-surface">
          <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <span className="text-body font-bold">급수/배수 펌프 자동, 수동 시퀀스 제어 회로</span>
            <span className="text-caption text-ink-3">공개문제 01번 / 7쪽</span>
          </figcaption>
          <div className="bg-white p-3">
            <div className="relative mx-auto w-fit max-w-full">
              <img src={asset("/exam/sequence_01.png")} alt="전기기능사 실기 공개문제 01번 시퀀스 제어회로도" className="block h-auto max-w-full" />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
                {activeBoxes.map((b) => (
                  <g key={b.label}>
                    <rect
                      x={b.x}
                      y={b.y}
                      width={b.w}
                      height={b.h}
                      rx={1.2}
                      fill="var(--color-accent)"
                      fillOpacity={0.3}
                      stroke="var(--color-accent-strong)"
                      strokeWidth={0.45}
                    />
                    <text
                      x={b.x}
                      y={Math.max(3, b.y - 1)}
                      fill="var(--color-accent-ink)"
                      fontSize={2.1}
                      fontWeight={700}
                      paintOrder="stroke"
                      stroke="var(--color-accent-soft)"
                      strokeWidth={0.45}
                    >
                      {b.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>
          <p className="border-t border-line px-4 py-2 text-caption text-ink-3">
            {focus ? "노란색으로 표시된 부분을 도면에서 확인하십시오." : "해설 제목을 누르면 도면의 해당 부분이 표시됩니다."}
          </p>
        </figure>

        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {FOCUS_SECTIONS.map((sec, idx) => {
            const on = focus === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setFocus(on ? null : sec.id)}
                aria-pressed={on}
                className={`flex flex-col justify-start rounded-md border-2 p-4 text-left transition ${on ? "border-accent-strong bg-accent-soft" : "border-line bg-surface hover:border-ink"}`}
              >
                <span className="flex items-center gap-2">
                  <span className="num flex h-6 w-6 items-center justify-center rounded-sm bg-ink text-caption font-bold text-accent">{idx + 1}</span>
                  <span className="text-body font-bold text-ink">{sec.title}</span>
                </span>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {sec.items.map(([lead, body]) => (
                    <li key={lead} className="text-caption leading-relaxed text-ink-2">
                      <strong className="text-ink">{lead}</strong> {body}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>
      </SubSection>

      <SubSection id="wiring" no={2} title="기구 내부 결선도" note="시험지에 실린 도면 그대로입니다. 누르면 크게 볼 수 있습니다.">
        <figure className="overflow-hidden rounded-md border border-line-strong bg-surface">
          <figcaption className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <span className="text-body font-bold">기구 내부 결선도 / 소켓 구성도</span>
            <span className="text-caption text-ink-3">공개문제 01번 / 9쪽</span>
          </figcaption>
          <button onClick={() => setZoom(true)} className="block w-full bg-white p-3" aria-label="기구 내부 결선도 크게 보기">
            <img src={asset("/exam/internal_wiring.png")} alt="전기기능사 공개문제 01번 기구 내부 결선도" className="mx-auto max-h-[460px] w-auto" />
          </button>
        </figure>
        <a href={asset("/exam/exam-01-18.pdf")} target="_blank" rel="noopener" className={`${btn.secondary} mt-4`}>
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
        <div role="dialog" aria-modal="true" aria-label="기구 내부 결선도" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4" onClick={() => setZoom(false)}>
          <img src={asset("/exam/internal_wiring.png")} alt="기구 내부 결선도" className="max-h-[92vh] max-w-full rounded-md bg-white p-2" />
        </div>
      )}
    </>
  );
}

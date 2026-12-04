"use client";

import { Fragment, useEffect, useRef, useState } from "react";

/** 용어 팝업: 어려운 말에 점선 밑줄을 긋고, 누르면 쉬운 뜻이 뜬다 */
export const TERMS: Record<string, string> = {
  전압: "전기를 미는 힘입니다. 단위는 V(볼트). 9V 건전지는 1.5V 건전지보다 6배 세게 밉니다.",
  전류: "전선 속을 흐르는 전기의 양입니다. 단위는 A(암페어), 작은 양은 mA(1000분의 1 A).",
  저항: "전기가 흐르기 어려운 정도입니다. 단위는 Ω(옴). 클수록 전기가 덜 흐릅니다.",
  직렬: "부품을 한 줄로 잇는 것. 길이 하나라서 하나가 끊기면 모두 멈춥니다.",
  병렬: "부품을 나란히 잇는 것. 갈림길이 생겨 부품마다 같은 전압을 받습니다.",
  합선: "부품을 거치지 않고 + 와 − 가 바로 이어진 것. 전류가 한꺼번에 흘러 뜨거워집니다.",
  접점: "스위치나 버튼 안에서 서로 붙었다 떨어지며 길을 잇고 끊는 금속 부분입니다.",
  극성: "+ 와 − 방향이 정해져 있다는 뜻입니다. LED, 부저, 건전지는 방향을 맞춰야 합니다.",
  과전압: "부품이 견딜 수 있는 것보다 높은 전압이 걸린 것. 전구가 끊어지거나 부품이 탑니다.",
};

const RE = new RegExp(`(${Object.keys(TERMS).join("|")})`, "g");

export function Term({ word, children }: { word: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);
  return (
    <span ref={ref} className="relative inline">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="cursor-help border-b border-dashed border-primary font-semibold text-inherit decoration-0 hover:text-primary"
      >
        {children ?? word}
      </button>
      {open && (
        <span role="tooltip" className="absolute left-0 top-full z-30 mt-1.5 block w-[260px] rounded-md border border-line bg-surface px-3 py-2.5 text-left text-caption font-normal leading-5 text-ink-2 shadow-panel">
          <b className="mb-0.5 block text-body text-ink">{word}</b>
          {TERMS[word]}
        </span>
      )}
    </span>
  );
}

/** 글 속 용어에 자동으로 밑줄. 같은 말은 처음 한 번만 */
export function Glossed({ text }: { text: string }) {
  const seen = new Set<string>();
  return (
    <>
      {text.split(RE).map((part, i) => {
        if (TERMS[part] && !seen.has(part)) {
          seen.add(part);
          return <Term key={i} word={part} />;
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

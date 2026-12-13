"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";

/** 용어 풀이: 어려운 말을 진하게 밑줄 긋고, 마우스를 올리면 아주 쉬운 말로 알려 준다 */
export const TERMS: Record<string, string> = {
  전압: "전기를 미는 힘입니다. 클수록 세게 밉니다. 단위는 V(볼트)입니다.",
  전류: "전선 속을 흐르는 전기의 양입니다. 단위는 A(암페어)입니다.",
  저항: "전기가 지나가기 어렵게 막는 정도입니다. 클수록 전기가 덜 흐릅니다. 단위는 Ω(옴)입니다.",
  직렬: "부품을 한 줄로 잇는 방법입니다. 하나가 끊기면 모두 멈춥니다.",
  병렬: "부품을 나란히 잇는 방법입니다. 길이 여러 갈래로 나뉩니다.",
  합선: "전기가 부품을 거치지 않고 +와 -로 바로 가는 것입니다. 금방 뜨거워집니다.",
  단락: "합선과 같은 말입니다. +와 -가 부품 없이 바로 이어진 상태입니다.",
  과전류: "부품이 견딜 수 있는 것보다 전기가 너무 많이 흐르는 것입니다. 부품이 뜨거워지거나 탑니다.",
  과전압: "부품이 견딜 수 있는 것보다 센 힘으로 전기를 미는 것입니다.",
  접점: "스위치 안에서 붙었다 떨어지며 전기 길을 잇고 끊는 금속입니다.",
  극성: "+와 - 방향이 정해져 있다는 뜻입니다. 거꾸로 끼우면 동작하지 않습니다.",
  단자: "전선을 끼우거나 연결하는 부품의 끝부분입니다.",
  배선: "부품과 부품을 전선으로 잇는 일입니다.",
  회로도: "전기 길을 약속된 기호로 그린 그림입니다.",
  "제품 케이스": "부품을 감싸는 제품의 겉 껍데기입니다.",
  계측기: "전기의 크기를 재는 도구입니다.",
  멀티미터: "전압과 전류를 하나로 잴 수 있는 계측기입니다.",
  BT1: "1번 건전지입니다. 회로에 전기를 보내는 힘의 출발점입니다.",
  SW1: "1번 스위치입니다. 밀어서 전기 길을 켜고 끕니다.",
  PB1: "1번 누름 버튼입니다. 누르고 있는 동안만 전기가 흐릅니다.",
  R1: "1번 저항입니다. 전기가 너무 많이 흐르지 않게 막아 줍니다.",
  LED1: "1번 LED입니다. 전기가 흐르면 빛이 납니다.",
  BZ1: "1번 부저입니다. 전기가 흐르면 소리가 납니다.",
  M1: "1번 모터입니다. 전기가 흐르면 돌아갑니다.",
};

const RE = new RegExp(`(${Object.keys(TERMS)
  .sort((a, b) => b.length - a.length)
  .join("|")})`, "g");

/** 어려운 말: 진한 글씨에 밑줄. 마우스를 올리거나 누르면 쉬운 뜻이 뜬다 */
export function Term({ word, children }: { word: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);
  // 풀이 상자가 화면 밖으로 잘리지 않게: 단어 아래 가운데에 두되 좌우 끝과 아래 끝 안으로 밀어 넣는다
  useLayoutEffect(() => {
    const t = tip.current;
    const r = ref.current?.getBoundingClientRect();
    if (!open || !t || !r) return;
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    const below = r.bottom + 6;
    const top = below + h > window.innerHeight - 8 ? r.top - h - 6 : below;
    t.style.left = `${left}px`;
    t.style.top = `${top}px`;
    t.style.visibility = "visible";
  }, [open]);
  return (
    <span ref={ref} className="relative inline" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-expanded={open}
        className="cursor-help font-bold text-inherit underline decoration-2 underline-offset-4"
      >
        {children ?? word}
      </button>
      {open && TERMS[word] && (
        <span ref={tip} role="tooltip" style={{ position: "fixed", left: 0, top: 0, visibility: "hidden" }} className="z-50 block w-max max-w-[240px] rounded-md bg-ink px-3 py-2 text-left text-caption font-semibold leading-5 text-surface shadow-panel">
          {TERMS[word]}
        </span>
      )}
    </span>
  );
}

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

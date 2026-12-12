"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PartIcon, btn } from "../../design/kit";
import { won } from "../../design/sections";
import type { FCircuit } from "../../design/freeCircuit";
import { CIRCUIT_KEY as STORE_KEY } from "../progress";
import { CheckMark } from "../CheckMark";

/**
 * 부품 주문 (디자인 시스템 10): 회로 만들기에서 만든 회로의 부품을 그대로 장바구니로 옮긴다.
 * 쇼핑몰은 전자 부품 종류가 가장 많은 디바이스마트 검색으로 잇는다.
 */

type Line = { key: string; id: string; name: string; spec: string; need: number; price: number; q: string };

const SHOP = { name: "디바이스마트", home: "https://www.devicemart.co.kr", search: (q: string) => `https://www.devicemart.co.kr/goods/search?keyword=${encodeURIComponent(q)}` };

const FLASHLIGHT: FCircuit = {
  parts: [
    { id: "BT1", type: "battery", x: 0, y: 0, rot: 0 },
    { id: "SW1", type: "switch", x: 0, y: 0, rot: 0 },
    { id: "R1", type: "resistor", x: 0, y: 0, rot: 0, ohms: 470 },
    { id: "LED1", type: "led", x: 0, y: 0, rot: 0 },
  ],
  wires: [
    { id: "w1", a: { p: "BT1", t: "b" }, b: { p: "SW1", t: "a" }, routed: true },
    { id: "w2", a: { p: "SW1", t: "b" }, b: { p: "R1", t: "a" }, routed: true },
    { id: "w3", a: { p: "R1", t: "b" }, b: { p: "LED1", t: "a" }, routed: true },
    { id: "w4", a: { p: "LED1", t: "b" }, b: { p: "BT1", t: "a" }, routed: true },
  ],
};

const BATTERY_LINE: Record<number, { id: string; spec: string; price: number; q: string }> = {
  1.5: { id: "battery_1_5v", spec: "AA 건전지 1개", price: 800, q: "AA 건전지" },
  3: { id: "battery_3v", spec: "AA 건전지 2개 + 2구 홀더", price: 2000, q: "AA 건전지 2구 홀더" },
  6: { id: "battery_6v", spec: "AA 건전지 4개 + 4구 홀더", price: 3500, q: "AA 건전지 4구 홀더" },
  9: { id: "battery_9v", spec: "네모난 건전지 + 스냅 단자", price: 1500, q: "9V 건전지" },
};

const ohm = (n: number) => (n >= 1000 ? `${n / 1000}kΩ` : `${n}Ω`);

function linesOf(c: FCircuit): Line[] {
  const count = (t: string) => c.parts.filter((p) => p.type === t).length;
  const out: Line[] = [];
  const volts = [...new Set(c.parts.filter((p) => p.type === "battery").map((p) => p.volts ?? 9))].sort((a, b) => a - b);
  for (const vv of volts) {
    const n = c.parts.filter((p) => p.type === "battery" && (p.volts ?? 9) === vv).length;
    const b = BATTERY_LINE[vv] ?? BATTERY_LINE[9];
    out.push({ key: `bt${vv}`, id: b.id, name: `건전지 ${vv}V`, spec: b.spec, need: n, price: b.price, q: b.q });
  }
  if (count("switch")) out.push({ key: "sw", id: "slideSwitch", name: "밀기 스위치", spec: "SS12D00, 밀어서 켜고 끄는 것", need: count("switch"), price: 300, q: "슬라이드 스위치 SS12D00" });
  const ohms = [...new Set(c.parts.filter((p) => p.type === "resistor").map((p) => p.ohms ?? 470))].sort((a, b) => a - b);
  for (const o of ohms)
    out.push({ key: `r${o}`, id: "resistor", name: `저항 ${ohm(o)}`, spec: "1/4W, 10개 묶음", need: 1, price: 500, q: `저항 ${o >= 1000 ? `${o / 1000}K` : o}옴 1/4W` });
  if (count("led")) out.push({ key: "led", id: "led", name: "LED 빨강", spec: "5mm, 10개 묶음", need: Math.ceil(count("led") / 10), price: 1000, q: "5mm LED 빨강" });
  if (count("lamp")) out.push({ key: "lamp", id: "lamp", name: "꼬마전구 + 소켓", spec: "3V, E10", need: count("lamp"), price: 1200, q: "꼬마전구 E10 소켓" });
  if (count("push")) out.push({ key: "pb", id: "pushButton_tactile", name: "누름 버튼", spec: "6×6mm 택트 스위치", need: count("push"), price: 200, q: "택트 스위치 6x6" });
  if (count("buzzer")) out.push({ key: "bz", id: "buzzer", name: "부저", spec: "능동 부저, 12mm", need: count("buzzer"), price: 700, q: "능동 부저 12mm" });
  if (count("motor")) out.push({ key: "m", id: "dcMotor", name: "DC 모터", spec: "130형, 3~6V", need: count("motor"), price: 1500, q: "130 DC 모터" });
  if (c.wires.length) out.push({ key: "wire", id: "breadboard_link", name: "점퍼 전선", spec: "꽂기만 하면 되는 전선, 20개", need: Math.ceil(c.wires.length / 20), price: 3000, q: "점퍼 와이어 수-수" });
  out.push({ key: "bb", id: "breadboard", name: "브레드보드", spec: "납땜 없이 꽂는 판", need: 1, price: 2500, q: "브레드보드 400홀" });
  return out;
}

function readSaved(): FCircuit | null {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as FCircuit;
    return Array.isArray(c.parts) && c.parts.length ? c : null;
  } catch {
    return null;
  }
}

export function Cart({ circuit, title }: { circuit?: FCircuit; title?: string } = {}) {
  const [mine, setMine] = useState<boolean | null>(null);
  const [lines, setLines] = useState<Line[]>(() => linesOf(FLASHLIGHT));
  const [qty, setQty] = useState<Record<string, number>>({});

  useEffect(() => {
    const saved = circuit ?? readSaved();
    const l = linesOf(saved ?? FLASHLIGHT);
    setMine(!!saved);
    setLines(l);
    setQty(Object.fromEntries(l.map((x) => [x.key, x.need])));
  }, [circuit]);

  const q = (k: string) => qty[k] ?? lines.find((l) => l.key === k)?.need ?? 0;
  const set = (k: string, n: number) => setQty((o) => ({ ...o, [k]: Math.max(0, n) }));
  const total = lines.reduce((s, l) => s + l.price * q(l.key), 0);
  const print = () => {
    document.documentElement.dataset.print = "cart";
    window.print();
    delete document.documentElement.dataset.print;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div>
        <p className={`mb-3 rounded-sm border-l-4 px-3 py-2 text-body ${mine ? "border-ok bg-ok-soft text-ok-ink" : "border-primary bg-primary-soft text-primary"}`}>
          {title ? `${title}에 쓴 부품을 그대로 담았습니다. 수량을 고르고 쇼핑몰에서 찾습니다.` : mine === null ? "회로를 확인하는 중…" : mine ? "회로 연결에서 만든 회로의 부품을 담았습니다. 회로를 고치면 여기도 바뀝니다." : "아직 만든 회로가 없어서 손전등(LED) 회로 준비물을 보여 줍니다."}{" "}
          {!title && (
            <Link href="/build" className="font-semibold underline-offset-2 hover:underline">
              회로 연결로 →
            </Link>
          )}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {lines.map((p) => (
            <div key={p.key} className="flex gap-3 rounded-md border border-line bg-surface p-3">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                <PartIcon id={p.id} size={56} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-body font-bold">{p.name}</p>
                <p className="text-caption text-ink-3">{p.spec}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="num text-body font-semibold">{won(p.price)}</span>
                  <span className="inline-flex items-center rounded-sm border border-line-strong">
                    <button onClick={() => set(p.key, q(p.key) - 1)} aria-label={`${p.name} 하나 빼기`} className="h-7 w-7 text-ink-2 hover:bg-surface-sunken">
                      −
                    </button>
                    <span className="num w-7 text-center text-body font-semibold">{q(p.key)}</span>
                    <button onClick={() => set(p.key, q(p.key) + 1)} aria-label={`${p.name} 하나 더`} className="h-7 w-7 text-ink-2 hover:bg-surface-sunken">
                      +
                    </button>
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1 text-caption text-ok-ink"><CheckMark /> 이 회로에 {p.need}개 필요</p>
                  <a href={SHOP.search(p.q)} target="_blank" rel="noopener noreferrer" className="text-caption font-semibold text-primary hover:underline">
                    {SHOP.name}에서 찾기 ↗
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div id="cart-print" className="h-fit rounded-md border border-line bg-surface lg:sticky lg:top-[120px]">
        <div className="border-b border-line px-4 py-2.5 text-body font-semibold">{title ? `${title} 준비물` : mine ? "내 회로 준비물" : "손전등 회로 준비물"}</div>
        <ul className="divide-y divide-line px-4">
          {lines.map((p) =>
            q(p.key) ? (
              <li key={p.key} className="flex justify-between py-2 text-body">
                <span className="text-ink-2">
                  {p.name} <span className="num text-ink-3">× {q(p.key)}</span>
                </span>
                <span className="num">{won(p.price * q(p.key))}</span>
              </li>
            ) : null,
          )}
        </ul>
        <div className="flex items-baseline justify-between border-t border-line-strong px-4 py-3">
          <span className="text-body font-semibold">합계</span>
          <span className="num text-title font-bold">{won(total)}</span>
        </div>
        <div className="flex flex-col gap-2 px-4 pb-4 print:hidden">
          <a href={SHOP.home} target="_blank" rel="noopener noreferrer" className={btn.primary}>
            {SHOP.name} 열기 ↗
          </a>
          <button onClick={print} className={btn.secondary}>
            준비물 목록 PDF로 저장
          </button>
          <p className="text-caption text-ink-3">값은 대략적인 값입니다. 실제 값은 쇼핑몰에서 확인합니다. 부품마다 ‘찾기’를 누르면 그 부품을 검색합니다.</p>
        </div>
      </div>
    </div>
  );
}

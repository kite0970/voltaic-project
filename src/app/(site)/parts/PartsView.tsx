"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { LIBRARY, PartIcon, btn } from "../../design/kit";
import { sfx } from "../../design/sound";

const PartViewer3D = dynamic(() => import("../../design/PartViewer3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 부품 불러오는 중…</div>,
});

/** 규격 한 줄 · 쓰는 법 · 조심할 점 (디자인 시스템 11: 이름은 쉽게, 규격은 한 줄로) */
const INFO: Record<string, { spec: string; use: string; care: string; sim?: boolean }> = {
  battery_9v: { spec: "9V 사각 건전지 · 550mAh", use: "+ 단자(작은 원)에서 전기가 나가 − 단자로 돌아와요.", care: "+와 −를 전선으로 바로 이으면 합선이에요.", sim: true },
  battery_3v: { spec: "AA 1.5V × 2 = 3V", use: "건전지를 한 줄로 이으면 전압이 더해져요.", care: "방향을 섞어 끼우면 전압이 줄어요." },
  slideSwitch: { spec: "SS12D00 · 1회로 2접점", use: "손잡이를 밀어 길을 이어 주거나 끊어요.", care: "켜 둔 채로 부품을 바꾸지 않아요.", sim: true },
  toggleSwitch: { spec: "MTS-102 · 250V 3A", use: "손잡이를 젖히면 그 상태가 유지돼요.", care: "가운데 다리가 공통(COM)이에요." },
  pushButton_tactile: { spec: "6×6mm 택트 스위치", use: "누르는 동안만 이어져요. 초인종에 써요.", care: "다리 네 개 중 마주 보는 두 개가 이미 이어져 있어요." },
  pushButton_22mm: { spec: "Ø22 · a접점(녹색) / b접점(적색)", use: "제어반의 PB1 기동, PB0 정지 버튼이에요.", care: "정지 버튼은 b접점이라 평소에 이어져 있어요." },
  led: { spec: "5mm 적색 · Vf 1.8~2.0V · 20mA", use: "긴 다리(+)를 건전지 + 쪽으로 이어요.", care: "저항 없이 이으면 바로 타요.", sim: true },
  lamp: { spec: "꼬마전구 3V 0.3A · E10", use: "방향 상관없이 전기를 받으면 빛나요.", care: "9V에 바로 이으면 끊어져요.", sim: true },
  pilotLamp: { spec: "Ø22 LED 표시등 · 12/24V", use: "운전(적색) · 정지(녹색) · 경보(황색)를 알려요.", care: "표시등 전압을 전원과 맞춰요." },
  buzzer: { spec: "능동 부저 12mm · 5V", use: "전기를 받으면 삐 소리를 내요.", care: "+ 표시가 있는 다리를 + 쪽으로." },
  dcMotor: { spec: "130형 DC 모터 · 3~6V", use: "전압이 높을수록 빨리 돌아요.", care: "돌기 시작할 때 전류가 크게 흘러요." },
  resistor: { spec: "탄소피막 · ±5% · 1/4W", use: "전기가 덜 흐르게 막아 LED를 지켜요.", care: "0.25W를 넘으면 뜨거워지고 타요.", sim: true },
  potentiometer: { spec: "B10k 선형 가변저항", use: "노브를 돌려 저항값을 바꿔요. 밝기 조절에 써요.", care: "끝까지 돌리면 0Ω에 가까워질 수 있어요." },
  fuse: { spec: "유리관 1A · 5×20mm", use: "너무 많이 흐르면 스스로 끊어져 회로를 지켜요.", care: "끊어지면 같은 값으로 바꿔요." },
  diode: { spec: "1N4007 · 1A 1000V", use: "한쪽으로만 전기를 보내요. 띠 쪽이 −예요.", care: "거꾸로 이으면 흐르지 않아요." },
  voltmeter: { spec: "DC 전압 측정 · 병렬 연결", use: "재고 싶은 부품 양 끝에 나란히 대요.", care: "전압계는 길 중간에 끼우지 않아요." },
  ammeter: { spec: "DC 전류 측정 · 직렬 연결", use: "길 중간을 끊고 그 사이에 끼워요.", care: "건전지에 바로 대면 합선이에요." },
};

export default function PartsView() {
  const all = LIBRARY.flatMap((g) => g.items.map(([id, name, desc]) => ({ id, name, desc, group: g.group })));
  const [group, setGroup] = useState<string>("전체");
  const [id, setId] = useState(all[0].id);
  const [spin, setSpin] = useState(true);
  const list = group === "전체" ? all : all.filter((p) => p.group === group);
  const cur = all.find((p) => p.id === id)!;
  const info = INFO[cur.id];

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px]">
      <section aria-label="부품 목록">
        <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="부품 종류">
          {["전체", ...LIBRARY.map((g) => g.group)].map((g) => (
            <button key={g} role="tab" aria-selected={group === g} onClick={() => (sfx.click(), setGroup(g))} className={`v-press h-8 rounded-sm border px-3 text-caption font-semibold ${group === g ? "border-primary bg-primary text-white" : "border-line-strong bg-surface text-ink-2 hover:border-primary-hover"}`}>
              {g}
              <span className={`num ml-1.5 ${group === g ? "text-white/70" : "text-ink-3"}`}>{g === "전체" ? all.length : all.filter((p) => p.group === g).length}</span>
            </button>
          ))}
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {list.map((p) => {
            const on = p.id === id;
            return (
              <li key={p.id}>
                <button onClick={() => (sfx.click(), setId(p.id))} aria-pressed={on} className={`v-press flex w-full flex-col overflow-hidden rounded-md border bg-surface text-left transition-colors ${on ? "border-primary ring-2 ring-primary-soft" : "border-line hover:border-primary-hover"}`}>
                  <span className="relative flex h-28 items-center justify-center bg-surface-sunken">
                    <PartIcon id={p.id} size={84} />
                    {INFO[p.id]?.sim && <span className="absolute left-2 top-2 rounded-[3px] bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-white">회로 만들기</span>}
                  </span>
                  <span className="border-t border-line px-3 py-2.5">
                    <span className="block text-body font-bold text-ink">{p.name}</span>
                    <span className="block truncate text-caption text-ink-3">{p.desc}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="self-start rounded-md border border-line bg-surface lg:sticky lg:top-20" aria-live="polite">
        <div className="relative h-[300px] border-b border-line bg-surface-sunken">
          <PartViewer3D id={cur.id} autoRotate={spin} />
          <button onClick={() => setSpin((s) => !s)} aria-pressed={spin} className={`${btn.ghost} absolute right-2 top-2 h-8 bg-surface/80 px-2.5 text-caption`}>
            {spin ? "돌리기 멈춤" : "자동으로 돌리기"}
          </button>
          <span className="absolute bottom-2 left-3 text-[11px] text-ink-3">끌어서 돌리고, 휠로 확대해요</span>
        </div>
        <div className="flex flex-col gap-3 p-4">
          <div>
            <p className="text-caption font-semibold text-ink-3">{cur.group}</p>
            <h2 className="text-title font-bold text-ink">{cur.name}</h2>
            <p className="text-body text-ink-2">{cur.desc}</p>
          </div>
          {info && (
            <dl className="flex flex-col gap-px overflow-hidden rounded-sm border border-line bg-line text-body">
              <div className="grid grid-cols-[72px_1fr] gap-3 bg-surface px-3 py-2">
                <dt className="text-caption font-semibold text-ink-3">규격</dt>
                <dd className="text-ink">{info.spec}</dd>
              </div>
              <div className="grid grid-cols-[72px_1fr] gap-3 bg-surface px-3 py-2">
                <dt className="text-caption font-semibold text-ink-3">쓰는 법</dt>
                <dd className="text-ink">{info.use}</dd>
              </div>
              <div className="grid grid-cols-[72px_1fr] gap-3 bg-warn-soft px-3 py-2">
                <dt className="text-caption font-semibold text-warn-ink">조심</dt>
                <dd className="text-warn-ink">{info.care}</dd>
              </div>
            </dl>
          )}
          {info?.sim ? <p className="text-caption text-primary">회로 만들기 왼쪽 부품 목록에서 바로 놓을 수 있어요.</p> : <p className="text-caption text-ink-3">회로 만들기에서는 아직 쓸 수 없어요. 준비 중이에요.</p>}
        </div>
      </aside>
    </div>
  );
}

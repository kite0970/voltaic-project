"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { LIBRARY, PartIcon, btn } from "../../design/kit";
import { sfx } from "../../design/sound";
import { SYMBOL_OF } from "../symbols";
import { Glyph } from "../learn/LiveDiagram";
import { KIND_MEAN, KIND_NAME } from "../learn/diagrams";
import { progress, useProgress } from "../progress";
import { BASIC_PARTS } from "../flow";
import { CheckMark } from "../CheckMark";

const PartStage3D = dynamic(() => import("./PartStage3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 부품 불러오는 중…</div>,
});

/** 규격 한 줄, 쓰는 법, 조심할 점 (디자인 시스템 11: 이름은 쉽게, 규격은 한 줄로) */
const INFO: Record<string, { spec: string; use: string; care: string; sim?: boolean }> = {
  battery_9v: { spec: "9V 사각 건전지 / 550mAh", use: "+ 단자(작은 원)에서 전기가 나가 − 단자로 돌아옵니다.", care: "+와 −를 전선으로 바로 이으면 합선입니다.", sim: true },
  battery_3v: { spec: "AA 1.5V × 2 = 3V", use: "건전지를 한 줄로 이으면 전압이 더해집니다.", care: "방향을 섞어 끼우면 전압이 줄어듭니다." },
  slideSwitch: { spec: "SS12D00 / 1회로 2접점", use: "손잡이를 밀어 길을 이어 주거나 끊습니다.", care: "켜 둔 채로 부품을 바꾸지 않습니다.", sim: true },
  toggleSwitch: { spec: "MTS-102 / 250V 3A", use: "손잡이를 젖히면 그 상태가 유지됩니다.", care: "가운데 다리가 공통(COM)입니다." },
  pushButton_tactile: { spec: "6×6mm 택트 스위치", use: "누르는 동안만 이어집니다. 초인종에 씁니다.", care: "다리 네 개 중 마주 보는 두 개가 이미 이어져 있습니다." },
  pushButton_22mm: { spec: "Ø22, a접점(녹색), b접점(적색)", use: "제어반의 PB1 기동, PB0 정지 버튼입니다.", care: "정지 버튼은 b접점이라 평소에 이어져 있습니다." },
  led: { spec: "5mm 적색, Vf 1.8~2.0V, 20mA", use: "긴 다리(+)를 건전지 + 쪽으로 잇습니다.", care: "저항 없이 이으면 바로 탑니다.", sim: true },
  lamp: { spec: "꼬마전구 3V 0.3A / E10", use: "방향 상관없이 전기를 받으면 빛납니다.", care: "9V에 바로 이으면 끊어집니다.", sim: true },
  pilotLamp: { spec: "Ø22 LED 표시등, 12V 또는 24V", use: "운전(적색), 정지(녹색), 경보(황색)를 알립니다.", care: "표시등 전압을 전원과 맞춥니다." },
  buzzer: { spec: "능동 부저 12mm / 5V", use: "전기를 받으면 삐 소리를 냅니다.", care: "+ 표시가 있는 다리를 + 쪽으로." },
  dcMotor: { spec: "130형 DC 모터 / 3~6V", use: "전압이 높을수록 빨리 돕니다.", care: "돌기 시작할 때 전류가 크게 흐릅니다." },
  resistor: { spec: "탄소피막, ±5%, 1/4W", use: "전기가 덜 흐르게 막아 LED를 지킵니다.", care: "0.25W를 넘으면 뜨거워지고 탑니다.", sim: true },
  potentiometer: { spec: "B10k 선형 가변저항", use: "노브를 돌려 저항값을 바꿉니다. 밝기 조절에 씁니다.", care: "끝까지 돌리면 0Ω에 가까워질 수 있습니다." },
  fuse: { spec: "유리관 1A / 5×20mm", use: "너무 많이 흐르면 스스로 끊어져 회로를 지킵니다.", care: "끊어지면 같은 값으로 바꿉니다." },
  diode: { spec: "1N4007 / 1A 1000V", use: "한쪽으로만 전기를 보냅니다. 띠 쪽이 −입니다.", care: "거꾸로 이으면 흐르지 않습니다." },
};

/** 멀티미터 한 대로 전압과 전류를 잰다. 모드마다 다이얼 위치, 빨간 리드 단자, 연결 방법이 다르다 */
const METER = {
  v: {
    label: "전압 측정 (V)",
    sym: "voltmeter",
    mean: "전압을 측정하는 계측기입니다. 부품 양쪽 단자에 병렬로 연결해 전압 차이를 확인하십시오.",
    spec: "다이얼 V⎓ / 빨간 리드 VΩ 단자, 검은 리드 COM 단자",
    use: "전압계는 부품 양쪽에 연결하고, 전류계는 전선 길 중간에 연결하십시오.",
    care: "전압 측정 중에는 리드를 전선 길 중간에 끼우지 않습니다.",
  },
  a: {
    label: "전류 측정 (A)",
    sym: "ammeter",
    mean: "전류의 세기를 측정하는 계측기입니다. 전선 경로 중간에 직렬로 연결해 흐르는 전류를 확인하십시오.",
    spec: "다이얼 A⎓ / 빨간 리드 10A 단자, 검은 리드 COM 단자",
    use: "전압계는 부품 양쪽에 연결하고, 전류계는 전선 길 중간에 연결하십시오.",
    care: "전류계를 부품 양쪽에 병렬로 연결하면 큰 전류가 흘러 위험할 수 있습니다.",
  },
} as const;

/** 메뉴 이름은 쉬운 말로: 무엇을 하는 부품인지 바로 알게 */
const GROUP_NAME: Record<string, string> = { "누르고 켜기": "스위치", "빛, 소리, 움직임": "전구와 부저", "지켜 주기": "저항과 보호", "재 보기": "측정기" };
const BASIC = BASIC_PARTS as readonly string[];

export default function PartsView() {
  const all = useMemo(() => {
    // 전압계와 전류계는 멀티미터 한 대로 합친다 (모드는 오른쪽 패널에서 바꾼다)
    const list = LIBRARY.flatMap((g) => g.items.filter(([id]) => id !== "ammeter").map(([id, name, desc]) => (id === "voltmeter" ? { id: "multimeter", name: "멀티미터", desc: "전압과 전류를 잽니다", group: GROUP_NAME[g.group] ?? g.group } : { id, name, desc, group: GROUP_NAME[g.group] ?? g.group })));
    // 기본 부품 5가지를 맨 앞에
    return [...BASIC.map((b) => list.find((p) => p.id === b)!).filter(Boolean), ...list.filter((p) => !BASIC.includes(p.id))];
  }, []);
  // 전체가 기본. 필수 5종은 카테고리로 따로 두지 않고 칸 색(연한 레몬)으로 구분한다
  const groups = ["전체", ...[...new Set(LIBRARY.map((g) => GROUP_NAME[g.group] ?? g.group))]];
  const [group, setGroup] = useState<string>("전체");
  const [id, setId] = useState(all[0].id);
  const [auto, setAuto] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const prog = useProgress();
  const list = group === "전체" ? all : all.filter((p) => p.group === group);
  const cur = all.find((p) => p.id === id)!;
  const [meter, setMeter] = useState<"v" | "a">("v");
  const isMeter = cur.id === "multimeter";
  const m = METER[meter];
  const info = isMeter ? m : INFO[cur.id];
  const sym = isMeter ? SYMBOL_OF[m.sym] : SYMBOL_OF[cur.id];
  const seenBasic = BASIC.filter((b) => prog.parts.includes(b)).length;
  useEffect(() => progress.seePart(id), [id]);

  // 저절로 다음 부품으로 (만지면 멈춤)
  useEffect(() => {
    if (!auto || open) return;
    const t = setTimeout(() => {
      const i = list.findIndex((p) => p.id === id);
      setId(list[(i + 1) % list.length].id);
    }, 7000);
    return () => clearTimeout(t);
  }, [auto, open, id, list]);

  const pick = (pid: string) => {
    sfx.click();
    setOpen(null);
    setAuto(false);
    setId(pid);
  };
  const step = (d: number) => {
    const i = list.findIndex((p) => p.id === id);
    pick(list[(i + d + list.length) % list.length].id);
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* 3D 부품 */}
        <section aria-label="부품 3D 보기" className="overflow-hidden rounded-md border border-line-strong bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <p className="flex items-center gap-2 text-caption font-semibold text-ink-3">
                {cur.group}
                {BASIC.includes(cur.id) && <span className="rounded-sm bg-accent-soft px-1.5 text-[11px] font-bold leading-4 text-ink ring-1 ring-ink">필수</span>}
              </p>
              <h2 className="text-[24px] font-bold tracking-[-0.02em]">{cur.name}</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={() => step(-1)} className={`${btn.secondary} h-9 px-3`} aria-label="이전 부품">
                ←
              </button>
              <button onClick={() => setAuto((a) => !a)} aria-pressed={auto} className={`${auto ? btn.primary : btn.secondary} h-9 px-3 text-caption`}>
                {auto ? "자동 넘김 켜짐" : "자동 넘김 꺼짐"}
              </button>
              <button onClick={() => step(1)} className={`${btn.secondary} h-9 px-3`} aria-label="다음 부품">
                →
              </button>
            </div>
          </div>
          <div className="relative h-[440px] bg-surface-sunken sm:h-[500px]">
            <PartStage3D id={cur.id} mode={meter} autoRotate={auto} open={open} onOpen={(h) => (setOpen(h), h && setAuto(false))} onGrab={() => setAuto(false)} />
            {auto && !open && (
              <span className="absolute inset-x-0 bottom-0 h-1 bg-line">
                <span key={id} className="v-autobar block h-full bg-primary" />
              </span>
            )}
          </div>
        </section>

        {/* 전기 기호: 크게 */}
        <aside className="flex flex-col overflow-hidden rounded-md border-2 border-ink bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-body font-bold">{isMeter ? "측정 모드와 전기 기호" : "전기 기호"}</span>
            {sym && <span className="num rounded-sm bg-ink px-2 py-0.5 text-body font-bold text-white">{sym.code}</span>}
          </div>
          {isMeter && (
            <div className="border-b border-line px-4 py-3">
              <div className="segmented w-full" role="group" aria-label="측정 모드">
                {(["v", "a"] as const).map((k) => (
                  <button key={k} type="button" className="seg-btn flex-1" aria-pressed={meter === k} onClick={() => (sfx.click(), setAuto(false), setMeter(k))}>
                    {METER[k].label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-caption text-ink-2">모드를 바꾸면 다이얼이 {meter === "v" ? "V⎓" : "A⎓"} 위치로 돌아가고, 빨간 리드가 {meter === "v" ? "VΩ" : "10A"} 단자에 꽂힙니다. 검은 리드는 늘 COM 단자에 꽂습니다.</p>
            </div>
          )}
          {sym ? (
            <>
              <div className="flex flex-1 items-center justify-center bg-white px-4 py-6">
                <Glyph kind={sym.kind} size={280} />
              </div>
              <div className="border-t border-line px-4 py-4">
                <p className="text-title font-bold">{KIND_NAME[sym.kind]}</p>
                <p className="mt-1 text-body text-ink-2">{isMeter ? m.mean : KIND_MEAN[sym.kind]}</p>
              </div>
            </>
          ) : (
            <p className="px-4 py-6 text-body text-ink-3">이 부품은 회로도에서 전용 기호 대신 이름으로 적습니다.</p>
          )}
          {info && (
            <dl className="grid grid-cols-[64px_1fr] gap-x-3 gap-y-2 border-t border-line px-4 py-3 text-body">
              <dt className="text-caption font-semibold text-ink-3">규격</dt>
              <dd className="text-ink">{info.spec}</dd>
              <dt className="text-caption font-semibold text-ink-3">쓰는 법</dt>
              <dd className="text-ink">{info.use}</dd>
              <dt className="text-caption font-semibold text-warn-ink">조심</dt>
              <dd className="text-warn-ink">{info.care}</dd>
            </dl>
          )}
        </aside>
      </div>

      {/* 부품 고르기: 네모 칸 */}
      <section aria-label="부품 고르기" className="rounded-md border border-line bg-surface p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="segmented" role="group" aria-label="부품 종류">
            {groups.map((g) => (
              <button key={g} type="button" className="seg-btn" aria-pressed={group === g} onClick={() => (sfx.click(), setGroup(g))}>
                {g}
              </button>
            ))}
          </div>
          <span className="flex items-center gap-2 text-body font-semibold text-ink-2">
            <span className="inline-block h-3.5 w-3.5 rounded-sm bg-accent-soft ring-1 ring-ink" aria-hidden />
            필수 부품 5종
            <span className={`num ${seenBasic >= 5 ? "text-ok-ink" : "text-ink"}`}>{seenBasic}/5</span>
          </span>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {list.map((p) => {
            const on = p.id === id;
            const seen = prog.parts.includes(p.id);
            const sy = SYMBOL_OF[p.id];
            const basic = BASIC.includes(p.id);
            return (
              <li key={p.id}>
                <button onClick={() => pick(p.id)} aria-pressed={on} aria-label={basic ? `${p.name} (필수 부품)` : p.name} className={`relative flex aspect-square w-full flex-col items-center justify-between rounded-md border-2 p-3 transition ${basic ? "bg-accent-soft" : "bg-surface"} ${on ? "border-ink" : basic ? "border-line-strong hover:border-ink" : "border-line hover:border-ink-3"}`}>
                  {seen && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-ok text-[10px] font-bold text-ink"><CheckMark size={9} label="확인함" /></span>}
                  <PartIcon id={p.id} size={76} />
                  {sy && <Glyph kind={sy.kind} size={64} />}
                  <span className="text-body font-bold text-ink">{p.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { SAMPLE, runFree, termPos, wirePoints, type FCircuit } from "../design/freeCircuit";
import { LedIndicator, PanelButton, PartImg, Seg, StatusStrip, btn, imgOf, v } from "../design/kit";
import { sfx } from "../design/sound";

/**
 * 홈 첫 화면 오른쪽: Volume. 1 '실시간 회로 테스트판' 자리에 회로 만들기의 손전등 회로를 그대로 올린 작은 작업판.
 * PB1, PB2로 켜고 끄고, 아래 설정으로 전압, 저항, 스위치, 합선을 바꿔 보면 진단과 수치가 바로 바뀐다.
 */
const VOLTS = [3, 6, 9] as const;
const OHMS = ["없음", "470Ω", "1kΩ"] as const;
const OHM_OF: Record<(typeof OHMS)[number], number> = { 없음: 0.5, "470Ω": 470, "1kΩ": 1000 };

function build(volts: number, ohm: (typeof OHMS)[number], sw: boolean, short: boolean, burned: string[]): FCircuit {
  const parts = SAMPLE.parts.map((p) => {
    if (p.type === "battery") return { ...p, volts };
    if (p.type === "resistor") return { ...p, ohms: OHM_OF[ohm] };
    if (p.type === "switch") return { ...p, on: sw };
    return { ...p, burned: burned.includes(p.id) };
  });
  const wires = short ? [...SAMPLE.wires, { id: "ws", a: { p: "B1", t: "b" as const }, b: { p: "B1", t: "a" as const }, routed: true }] : SAMPLE.wires;
  return { parts, wires };
}

export function HeroBench() {
  const [power, setPower] = useState(true);
  const [volts, setVolts] = useState<(typeof VOLTS)[number]>(9);
  const [ohm, setOhm] = useState<(typeof OHMS)[number]>("470Ω");
  const [sw, setSw] = useState(true);
  const [short, setShort] = useState(false);
  const [burned, setBurned] = useState<string[]>([]);

  const c = useMemo(() => build(volts, ohm, sw, short, burned), [volts, ohm, sw, short, burned]);
  const { circuit, result: r, issues } = useMemo(() => runFree(c, power), [c, power]);
  const newlyBurned = circuit.parts.filter((p) => p.burned && !burned.includes(p.id)).map((p) => p.id);
  useEffect(() => {
    if (newlyBurned.length) {
      sfx.danger();
      setBurned((b) => [...b, ...newlyBurned]);
    }
  }, [newlyBurned.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  const top = issues[0];
  const led = circuit.parts.find((p) => p.id === "L1")!;
  const lit = power && (r.brightness.L1 ?? 0) > 0.25;
  const mA = Math.abs(r.batteryI) * 1000;
  const resW = Math.pow(r.partI.R1 ?? 0, 2) * OHM_OF[ohm];
  const state = !power ? { t: "차단", cls: "border-line-strong bg-surface-sunken text-ink-2" } : short || top?.level === "danger" ? { t: "위험", cls: "border-danger bg-danger-soft text-danger-ink" } : { t: "운전 중", cls: "border-ok bg-ok-soft text-ok-ink" };

  const fix = () => {
    sfx.click();
    if (short) return setShort(false);
    if (top?.code === "led-burn" || top?.code === "burned") {
      setOhm("470Ω");
      setBurned([]);
      return;
    }
    if (top?.code === "stopped") return setPower(true);
    if (top?.code === "switch-off") return setSw(true);
  };
  const action =
    short ? "합선 전선 제거" : top?.code === "led-burn" || top?.code === "burned" ? "보호 저항 추가" : top?.code === "stopped" ? "PB1 투입" : top?.code === "switch-off" ? "스위치 닫기" : "";
  const reset = () => {
    sfx.click();
    setPower(true);
    setVolts(9);
    setOhm("470Ω");
    setSw(true);
    setShort(false);
    setBurned([]);
  };

  const plus = new Set(["w1"]);
  return (
    <div className="overflow-hidden border-[1.5px] border-ink bg-surface">
      {/* 제목, 상태, 제어반 */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="text-title font-bold">실시간 회로 테스트판</span>
          <span className={`border px-2 py-0.5 text-caption font-bold ${state.cls}`}>{state.t}</span>
        </div>
        <div className="flex items-end gap-3">
          <PanelButton code="PB1" label="투입" color="green" pressed={power} onClick={() => (sfx.click(), setPower(true))} />
          <PanelButton code="PB2" label="차단" color="red" pressed={!power} onClick={() => (sfx.click(), setPower(false))} />
          <span className="mx-1 h-12 w-px bg-line-strong" />
          <LedIndicator code="L1" on={lit} />
          <button onClick={reset} className={`${btn.secondary} ml-2 h-9 px-3`}>
            초기화
          </button>
        </div>
      </div>

      {/* 진단 한 줄 */}
      {top && (
        <StatusStrip
          tone={top.level}
          title={top.level === "ok" ? "회로가 정상 동작합니다." : top.title}
          hint={top.level === "ok" ? `현재 ${mA.toFixed(1)} mA가 흐르며 L1이 점등되었습니다.` : top.code === "stopped" ? "PB1 투입 버튼을 누르면 전원이 다시 들어옵니다." : top.why}
          action={
            action ? (
              <button onClick={fix} className={btn.secondary}>
                {action}
              </button>
            ) : undefined
          }
        />
      )}

      {/* 작업판 */}
      <div className="blueprint border-y border-line p-3">
        <svg viewBox="40 40 700 300" className="block h-auto w-full overflow-visible" role="img" aria-label="손전등 회로. S1을 누르면 스위치가 열리고 닫힙니다">
          {circuit.wires.map((w) => {
            const pts = wirePoints(circuit, w)
              .map((pt) => `${pt.x},${pt.y}`)
              .join(" ");
            const on = power && Math.abs(r.wireI[w.id] ?? 0) > 0.001;
            const col = w.id === "ws" ? v("wire-fault") : plus.has(w.id) || w.id === "w2" || w.id === "w3" ? v("kec-dc-plus") : v("kec-dc-minus");
            return (
              <g key={w.id}>
                <polyline points={pts} fill="none" stroke={col} strokeWidth={4} strokeLinejoin="round" style={{ transition: "stroke 300ms ease" }} />
                <polyline points={pts} fill="none" stroke={v("flow")} strokeWidth={4} strokeDasharray="8 10" style={{ animation: "flow 0.5s linear infinite", opacity: on ? 1 : 0, transition: "opacity 300ms ease" }} />
              </g>
            );
          })}
          {circuit.parts.map((p) => {
            const partLit = p.id === "L1" && lit;
            const glow = p.id === "L1" && power ? Math.min(1, r.brightness.L1 ?? 0) : 0;
            const isSw = p.type === "switch";
            const toggleSw = () => (sfx.click(), setSw((x) => !x));
            return (
              <g
                key={p.id}
                {...(isSw
                  ? {
                      role: "button",
                      tabIndex: 0,
                      "aria-pressed": sw,
                      "aria-label": `스위치 S1 ${sw ? "닫힘" : "열림"}. 눌러서 전환`,
                      onClick: toggleSw,
                      onKeyDown: (e: React.KeyboardEvent) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), toggleSw()),
                      style: { cursor: "pointer", outline: "none" },
                      className: "hero-sw",
                    }
                  : {})}
              >
                {isSw && <rect x={p.x - 52} y={p.y - 44} width={104} height={80} rx={6} fill="transparent" stroke={v("ink")} strokeWidth={1.5} strokeDasharray="4 4" opacity={0.5} />}
                {p.id === "L1" && <circle cx={p.x} cy={p.y - 8} r={20 + glow * 20} fill="#ff4d4d" opacity={glow * 0.22} style={{ transition: "r 300ms ease, opacity 300ms ease" }} />}
                <g transform={`rotate(${p.type === "led" ? 0 : p.rot} ${p.x} ${p.y})`}>
                  <PartImg id={imgOf(p, partLit)} cx={p.x} cy={p.y} size={p.type === "resistor" ? 92 : 78} />
                </g>
                {(["a", "b"] as const).map((t) => {
                  const tp = termPos(p, t);
                  return <circle key={t} cx={tp.x} cy={tp.y} r={6} fill="#fff" stroke={v("ink")} strokeWidth={2} />;
                })}
                <text x={p.x + (p.type === "battery" || p.type === "led" ? 56 : 0)} y={p.type === "battery" || p.type === "led" ? p.y + 5 : p.y - 50} textAnchor="middle" className="num" fontSize={15} fontWeight={700} fill={v("ink")}>
                  {p.id === "R1" ? `R1 ${ohm}` : p.id === "B1" ? `B1 ${volts}V` : isSw ? `S1 ${sw ? "닫힘" : "열림"}` : p.id}
                  {p.id === "L1" && led.burned ? " 손상" : ""}
                </text>
              </g>
            );
          })}
          <g transform="translate(566 300)">
            <rect width={170} height={30} fill={v("ink")} />
            <text x={14} y={20} className="num" fontSize={13} fontWeight={700} fill="#F7F249">
              vol.1
            </text>
            <text x={62} y={20} className="num" fontSize={12} fill="#fff">
              손전등 / DC LED
            </text>
          </g>
        </svg>
      </div>

      {/* 설정 */}
      <div className="flex flex-wrap gap-5 border-b border-line px-5 py-4">
        <Seg label="전압 (B1)" value={volts} options={VOLTS} onChange={(x) => (sfx.click(), setVolts(x))} render={(x) => `${x}V`} />
        <Seg label="저항 (R1)" value={ohm} options={OHMS} onChange={(x) => (sfx.click(), setOhm(x))} />
        <Seg label="스위치 (S1)" value={sw ? "닫힘" : "열림"} options={["닫힘", "열림"] as const} onChange={(x) => (sfx.click(), setSw(x === "닫힘"))} />
        <Seg label="합선 테스트" value={short ? "합선" : "정상"} options={["정상", "합선"] as const} onChange={(x) => (sfx.click(), setShort(x === "합선"))} />
      </div>

      {/* 수치 4칸 */}
      <div className="grid grid-cols-2 divide-x divide-y divide-line sm:grid-cols-4 sm:divide-y-0">
        {[
          { k: "전압", u: "V", val: power ? r.batteryV.toFixed(2) : "0.00", note: "전류를 미는 힘" },
          { k: "전류", u: "mA", val: power ? mA.toFixed(1) : "0.0", note: "LED 적정 전류 20 mA", hot: true },
          { k: "밝기", u: "%", val: String(Math.round((power ? r.brightness.L1 ?? 0 : 0) * 100)), note: "적정 전류 기준" },
          { k: "소비 전력", u: "W", val: power ? resW.toFixed(2) : "0.00", note: "저항 한계 0.25 W" },
        ].map((m) => (
          <div key={m.k} className={`px-4 py-4 ${m.hot ? "border-l-4 border-l-accent bg-accent-soft" : ""}`}>
            <p className="text-caption font-bold text-ink">
              {m.k} <span className="num font-normal text-ink-3">{m.u}</span>
            </p>
            <p className="num mt-1 text-[30px] font-bold leading-none tabular-nums">
              {m.val}
              <span className="ml-1 text-caption font-normal text-ink-3">{m.u}</span>
            </p>
            <p className="mt-2 text-caption text-ink-3">{m.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

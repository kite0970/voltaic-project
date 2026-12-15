"use client";

import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { btn } from "../design/kit";
import { sfx } from "../design/sound";
import { CheckMark } from "./CheckMark";
import { Glossed, Term } from "./Glossary";

/**
 * 홈 첫 화면 오른쪽: 밀고, 막고, 바로 보기.
 * 건전지 앞에 저항(R1)이 있고, 그 뒤에 전구와 모터가 나란히 이어진 회로.
 * 전압 슬라이더로 미는 힘을, 저항 슬라이더로 막는 정도를 바꾸면 전구 밝기와 모터 속도가 바로 바뀐다.
 * 맨 위 미션(가장 밝게, 아주 천천히, 과전류 한 번)을 하나씩 해 본다.
 */
const MISSIONS = [
  { id: "bright", t: "전구를 가장 밝게 켜기" },
  { id: "slow", t: "모터를 아주 천천히 돌리기" },
  { id: "spark", t: "과전류를 한 번 일으켜 보기" },
] as const;
type MissionId = (typeof MISSIONS)[number]["id"];

/** 전구 20Ω와 모터 30Ω가 나란히 이어져 합쳐서 12Ω. 그 앞에 저항 R1 */
const LOAD = 12;
/** 전구와 모터에 걸리는 전압이 이보다 크면 과전류 */
const OVER = 9;

export function HeroBench() {
  const [volts, setVolts] = useState(6);
  const [ohm, setOhm] = useState(10);
  const [done, setDone] = useState<MissionId[]>([]);

  const vp = (volts * LOAD) / (ohm + LOAD);
  const over = vp > OVER;
  const bright = Math.min(1, (vp / 6) ** 2);
  const motor = Math.min(1, vp / 6);
  const running = vp > 0.05;

  // 미션: 조건을 한 번이라도 만족하면 완료로 남긴다
  const hit: MissionId | null = over ? "spark" : bright >= 0.95 ? "bright" : motor > 0.02 && motor < 0.25 ? "slow" : null;
  useEffect(() => {
    if (hit && !done.includes(hit)) {
      if (hit === "spark") sfx.danger();
      else sfx.ok();
      setDone((d) => [...d, hit]);
    }
  }, [hit, done]);

  // 모터 날개: 속도만큼 돈다
  const fan = useRef<SVGGElement>(null);
  const speed = useRef(0);
  speed.current = over ? 1 : motor;
  useEffect(() => {
    let ang = 0;
    let last = performance.now();
    let id = requestAnimationFrame(function step(t) {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      ang = (ang + speed.current * 1400 * dt) % 360;
      fan.current?.setAttribute("transform", `rotate(${ang})`);
      id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const reset = () => {
    sfx.click();
    setVolts(6);
    setOhm(10);
    setDone([]);
  };

  return (
    <div className="overflow-hidden border-[1.5px] border-ink bg-surface">
      {/* 오늘의 실험: 맨 위 */}
      <div className="border-b border-line px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <span className="v1-badge">오늘의 실험</span>
          <span className={`num text-body font-bold ${done.length === MISSIONS.length ? "text-ok-ink" : "text-ink"}`}>
            {done.length}/{MISSIONS.length}
          </span>
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {MISSIONS.map((m) => {
            const ok = done.includes(m.id);
            return (
              <li key={m.id} className={`flex items-center gap-2 border px-3 py-2 ${ok ? "border-ok bg-ok-soft" : "border-line-strong bg-surface"}`}>
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${ok ? "bg-ok text-ink" : "border border-line-strong"}`}>{ok && <CheckMark size={10} label="완료" />}</span>
                <span className={`text-caption font-bold ${ok ? "line-through decoration-ok" : ""}`}>
                  <Glossed text={m.t} />
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="px-5 pt-4">
        <p className="text-title font-bold">밀고, 막고, 바로 보기</p>
        <p className="mt-1 text-body text-ink-2">
          <Term word="전압" />을 올리면 빨라지고, <Term word="저항" />을 올리면 느려집니다. 슬라이더를 끌어 보십시오.
        </p>
      </div>

      {/* 왼쪽 회로, 오른쪽 조절 */}
      <div className="mt-4 grid border-y border-line sm:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="blueprint border-b border-line p-3 sm:border-b-0 sm:border-r">
          <svg viewBox="0 0 560 320" className="block h-auto w-full" role="img" aria-label="건전지, 저항, 전구, 모터가 이어진 회로">
            <path d="M90 250 V70 H260 M340 70 H470 V120 M470 200 V250 H90 M470 120 H380 V150 M380 196 V250" fill="none" stroke="var(--color-kec-dc-minus)" strokeWidth={4} />
            <path d="M90 160 V70 H260" fill="none" stroke="var(--color-kec-dc-plus)" strokeWidth={4} />
            <path
              d="M90 250 V70 H260 M340 70 H470 V250 H90"
              fill="none"
              stroke="var(--color-flow)"
              strokeWidth={4}
              strokeDasharray="6 14"
              style={{ opacity: running ? 1 : 0, animation: running ? `flow ${Math.max(0.12, 1.2 - vp * 0.1)}s linear infinite` : "none" }}
            />
            <image href={asset("/parts/battery_9v.png")} x={50} y={150} width={80} height={80} />
            <image href={asset("/parts/resistor.png")} x={256} y={40} width={88} height={60} />
            <circle cx={470} cy={150} r={30 + bright * 26} fill="var(--color-accent)" opacity={bright * 0.8} style={{ transition: "r 200ms ease, opacity 200ms ease" }} />
            <image href={asset(bright > 0.15 ? "/parts/lamp-on.png" : "/parts/lamp.png")} x={436} y={112} width={68} height={88} />
            <image href={asset("/parts/dcMotor.png")} x={340} y={140} width={80} height={60} />
            <g transform="translate(330 172)">
              <g ref={fan}>
                <path
                  d="M0 0 C-4 -16 8 -22 10 -14 C12 -8 6 -2 0 0z M0 0 C16 -4 22 8 14 10 C8 12 2 6 0 0z M0 0 C4 16 -8 22 -10 14 C-12 8 -6 2 0 0z M0 0 C-16 4 -22 -8 -14 -10 C-8 -12 -2 -6 0 0z"
                  fill="var(--color-kec-n)"
                />
                <circle r={3} fill="var(--color-ink)" />
              </g>
            </g>
            {over && (
              <path key={`${volts}-${ohm}`} className="hero-spark" d="M440 96 l12 -8 -4 12 14 -4 -10 12" fill="none" stroke="var(--color-danger)" strokeWidth={4} />
            )}
            <g className="num" fontSize={14} fontWeight={700} fill="var(--color-ink)">
              <text x={40} y={146}>
                BT1 {volts.toFixed(1)}V
              </text>
              <text x={276} y={34}>
                R1 {ohm}Ω
              </text>
              <text x={452} y={222}>
                전구
              </text>
              <text x={352} y={222}>
                모터
              </text>
            </g>
          </svg>
        </div>
        <div className="flex flex-col gap-5 px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-caption font-bold">
              상태
              <span className={`border px-2 py-0.5 ${over ? "border-danger bg-danger-soft text-danger-ink" : running ? "border-ok bg-ok-soft text-ok-ink" : "border-line-strong bg-surface-sunken text-ink-2"}`}>
                {over ? "위험" : running ? "동작 중" : "멈춤"}
              </span>
            </span>
            <button type="button" onClick={reset} className={`${btn.secondary} h-9 px-3`}>
              초기화
            </button>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between text-body font-bold">
              <span>
                <Term word="전압" /> (미는 힘)
              </span>
              <output className="num text-lead font-bold tabular-nums">{volts.toFixed(1)} V</output>
            </span>
            <input type="range" className="range" min={0} max={12} step={0.5} value={volts} onChange={(e) => setVolts(Number(e.target.value))} aria-label="전압" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between text-body font-bold">
              <span>
                <Term word="저항" /> (막는 정도)
              </span>
              <output className="num text-lead font-bold tabular-nums">{ohm} Ω</output>
            </span>
            <input type="range" className="range" min={0} max={60} step={1} value={ohm} onChange={(e) => setOhm(Number(e.target.value))} aria-label="저항" />
          </label>
        </div>
      </div>

      {over && (
        <p role="status" className="flex items-center gap-2 border-b border-danger bg-danger-soft px-5 py-3 text-body font-bold text-danger-ink">
          <Term word="과전류" />
          입니다. 저항이 너무 작아 전구가 견딜 수 있는 것보다 전기가 많이 흐릅니다. 저항을 올리십시오.
        </p>
      )}

      {/* 결과 막대: 슬라이더와 간격을 두고 맨 아래에 */}
      <div className="mt-8 grid gap-3 border-t border-line px-5 py-5">
        <Meter label="전구 밝기" value={bright} fill="var(--color-accent)" />
        <Meter label="모터 속도" value={motor} fill="var(--color-kec-n)" />
      </div>
    </div>
  );
}

/** 결과 막대: 채운 색만 다르고 모양은 같다 */
function Meter({ label, value, fill }: { label: string; value: number; fill: string }) {
  const pct = Math.round(value * 100);
  return (
    <div className="grid grid-cols-[84px_minmax(0,1fr)_48px] items-center gap-3 text-body font-bold">
      <span>{label}</span>
      <div className="h-3.5 overflow-hidden rounded-full border-[1.5px] border-ink bg-surface-sunken" role="meter" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full" style={{ width: `${pct}%`, background: fill, transition: "width 200ms ease" }} />
      </div>
      <span className="num text-right tabular-nums">{pct}%</span>
    </div>
  );
}

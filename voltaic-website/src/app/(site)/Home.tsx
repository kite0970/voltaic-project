"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { asset } from "@/lib/asset";
import { sfx } from "../design/sound";
import { EXTRA, STEPS } from "./flow";
import { Glossed } from "./Glossary";
import { WireBand } from "./WireBand";

/* 홈: 모눈종이 첫 화면(왼쪽 소개, 오른쪽 학습과 실전 미리보기) → 다섯 단계 → 단계마다 작은 체험 → 심화 과정.
   구역 사이는 실선 대신 전선 띠로 나누고, 모든 바탕에 모노톤 래스터 톤을 깐다 */

const PARTS = [
  { img: "battery_9v", n: "건전지", sym: <path d="M4 32h16M20 20v24M28 12v40M36 20v24M44 12v40M44 32h16" stroke="#111110" strokeWidth="3" fill="none" /> },
  {
    img: "slideSwitch",
    n: "스위치",
    sym: (
      <>
        <path d="M2 40h18l24-16M44 40h18" stroke="#111110" strokeWidth="3" fill="none" />
        <circle cx="20" cy="40" r="3" fill="#111110" />
        <circle cx="44" cy="40" r="3" fill="#111110" />
      </>
    ),
  },
  {
    img: "resistor",
    n: "저항",
    sym: (
      <>
        <path d="M2 32h14M48 32h14" stroke="#111110" strokeWidth="3" />
        <rect x="16" y="24" width="32" height="16" fill="#fff" stroke="#111110" strokeWidth="3" />
      </>
    ),
  },
  {
    img: "led",
    n: "LED",
    sym: (
      <>
        <path d="M2 32h18M42 32h20M20 20v24l22-12z M42 20v24" stroke="#111110" strokeWidth="3" fill="#fff" />
        <path d="M40 14l8-8M46 18l8-8" stroke="#111110" strokeWidth="2" />
      </>
    ),
  },
  {
    img: "lamp",
    n: "전구",
    sym: (
      <>
        <circle cx="32" cy="32" r="14" fill="#fff" stroke="#111110" strokeWidth="3" />
        <path d="M22 22l20 20M42 22L22 42M2 32h16M46 32h16" stroke="#111110" strokeWidth="3" />
      </>
    ),
  },
];

const TABS = {
  l: { cap: "부품과 기호를 익히고 회로를 이어 도면으로 읽습니다", steps: ["부품과 기호 익히기", "회로 연결하기", "전기 도면 읽기"] },
  p: { cap: "제품을 고르고 안에 회로를 넣어 동작을 확인합니다", steps: ["제품 고르기", "케이스 열고 부품 넣기", "스위치로 동작 확인"] },
} as const;

const still = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 부드러운 불빛: 렌즈 쪽은 진하고 멀어질수록 옅어지는 세 겹 */
function Beam({ id, x, y, h }: { id: string; x: number; y: number; h: number }) {
  return (
    <>
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={x} cy={y} r="190">
        <stop offset="0" stopColor="#fffef0" />
        <stop offset=".35" stopColor="#fbf79a" />
        <stop offset="1" stopColor="#f7f249" stopOpacity="0" />
      </radialGradient>
      {[
        [h * 0.55, 70, 0.55],
        [h * 0.8, 110, 0.32],
        [h * 1.05, 160, 0.2],
      ].map(([hh, H, op]) => (
        <path key={H} d={`M${x} ${y - hh} L520 ${y - H} V${y + H} L${x} ${y + hh}Z`} fill={`url(#${id})`} opacity={op} />
      ))}
    </>
  );
}

const G = "#111110";
const small = "hp-small";

function HeroStage() {
  const [tab, setTab] = useState<"l" | "p">("l");
  const [s, setS] = useState(1);
  const [pi, setPi] = useState(0);
  const [tick, setTick] = useState(0); // 누를 때마다 자동 넘김을 처음부터 다시 센다
  useEffect(() => {
    if (still()) return;
    const t = window.setInterval(() => {
      if (tab === "l" && s === 1) {
        setPi((i) => {
          if (i < PARTS.length - 1) return i + 1;
          setS(2);
          return 0;
        });
        return;
      }
      setS((x) => (x % 3) + 1);
    }, 2800);
    return () => window.clearInterval(t);
  }, [tab, s, tick]);
  const restart = () => setTick((n) => n + 1);
  const p = PARTS[pi];
  const on = (n: number) => ({ opacity: s === n ? 1 : 0, transition: "opacity .5s" });
  return (
    <div className="hp-card hp-stage">
      <div className="hp-stage-top">
        <b>{TABS[tab].cap}</b>
        <div className="hp-seg" role="tablist" aria-label="미리보기 종류">
          {(["l", "p"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => (sfx.click(), setTab(t), setS(1), setPi(0), restart())}>
              {t === "l" ? "학습" : "실전"}
            </button>
          ))}
        </div>
      </div>
      <div className="hp-hero" data-t={tab} data-s={s}>
        {tab === "l" && s === 1 && (
          <>
            <button className="hp-arrow" style={{ left: 12 }} type="button" aria-label="이전 부품" onClick={() => (setPi((pi + PARTS.length - 1) % PARTS.length), restart())}>
              ←
            </button>
            <button className="hp-arrow" style={{ right: 12 }} type="button" aria-label="다음 부품" onClick={() => (setPi((pi + 1) % PARTS.length), restart())}>
              →
            </button>
          </>
        )}
        <svg viewBox="0 0 520 320" role="img" aria-label="학습: 부품과 기호 익히기, 회로 연결하기, 전기 도면 읽기. 실전: 제품 고르기, 케이스를 열어 부품 넣기, 스위치로 동작 확인">
          <rect width="520" height="320" fill="#fff" />
          <defs>
            <pattern id="hp-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0 H0 V20" fill="none" stroke="#11111014" />
            </pattern>
          </defs>
          {tab === "l" ? (
            <g>
              <g style={on(1)}>
                <text x="260" y="38" textAnchor="middle" className="hp-cap">
                  {p.n}
                </text>
                <rect x="80" y="56" width="168" height="200" fill="#f4f4f2" stroke="#11111059" />
                <image href={asset(`/parts/${p.img}.png`)} x="96" y="72" width="136" height="136" />
                <text x="164" y="240" textAnchor="middle" className={small}>
                  부품
                </text>
                <path d="M258 156 h20" stroke={G} strokeWidth="2.5" />
                <path d="M274 150 l8 6 -8 6" fill="none" stroke={G} strokeWidth="2.5" />
                <rect x="292" y="56" width="168" height="200" fill="url(#hp-grid)" stroke={G} strokeWidth="1.5" />
                <g transform="translate(328 90) scale(1.5)">{p.sym}</g>
                <text x="376" y="240" textAnchor="middle" className={small}>
                  전기 기호
                </text>
                <g transform="translate(260 290)">
                  {PARTS.map((_, i) => (
                    <circle key={i} cx={(i - 2) * 14} cy="0" r="4" fill={i === pi ? G : "#11111040"} />
                  ))}
                </g>
              </g>
              <g style={on(2)}>
                <rect x="12" y="48" width="496" height="260" fill="url(#hp-grid)" />
                <text x="24" y="34" className="hp-cap">
                  부품을 전선으로 이어 닫힌 회로를 만듭니다
                </text>
                <path className={`hp-wire ${s === 2 ? "is-on" : ""}`} d="M100 140 V96 H180 M240 96 H296 M364 96 H430 V150" stroke="#ef4444" strokeWidth="3.5" fill="none" />
                <path className={`hp-wire ${s === 2 ? "is-on" : ""}`} d="M430 212 V250 H100 V206" stroke="#1e293b" strokeWidth="3.5" fill="none" />
                <image href={asset("/parts/battery_9v.png")} x="66" y="140" width="68" height="66" />
                <image href={asset("/parts/slideSwitch.png")} x="180" y="74" width="60" height="44" />
                <image href={asset("/parts/resistor.png")} x="294" y="74" width="72" height="44" />
                <image href={asset("/parts/led.png")} x="404" y="148" width="52" height="66" />
                <g className={small}>
                  <text x="56" y="132">BT1</text>
                  <text x="190" y="72">SW1</text>
                  <text x="314" y="72">R1</text>
                  <text x="456" y="190">LED1</text>
                </g>
              </g>
              <g style={on(3)}>
                <rect x="12" y="48" width="496" height="260" fill="url(#hp-grid)" />
                <text x="24" y="34" className="hp-cap">
                  도면 기호로 그린 회로에서 전류 길을 읽습니다
                </text>
                <g stroke={G} strokeWidth="3" fill="none">
                  <path d="M100 250 V96 H190 M230 96 H300 M360 96 H430 V160 M430 200 V250 H100" />
                  <path d="M84 170 h32 M92 184 h16" strokeWidth="4" />
                  <path d="M190 96 H230" />
                  <circle cx="190" cy="96" r="4" fill={G} />
                  <circle cx="230" cy="96" r="4" fill={G} />
                  <rect x="300" y="84" width="60" height="24" fill="#fff" />
                  <path d="M414 160 h32 l-16 32 z M414 196 h32" fill="#fff" />
                  <path d="M450 168 l12 -10 M452 182 l12 -10" />
                </g>
                {s === 3 && <path className="hp-flow" d="M100 250 V96 H300 M360 96 H430 V250 H100" stroke="#ffcc33" strokeWidth="4" fill="none" />}
                <g className={small}>
                  <text x="56" y="132">BT1</text>
                  <text x="190" y="72">SW1</text>
                  <text x="314" y="72">R1</text>
                  <text x="456" y="190">LED1</text>
                </g>
              </g>
            </g>
          ) : (
            <g>
              <g style={on(1)}>
                <text x="260" y="34" textAnchor="middle" className="hp-cap">
                  어떤 제품을 열어 볼까요?
                </text>
                <g transform="translate(24 56)">
                  <rect width="150" height="200" fill="#fcf9c4" stroke={G} strokeWidth="2.5" />
                  <image href={asset("/parts/home/flashlight.png")} x="8" y="40" width="134" height="100" />
                  <text x="75" y="182" textAnchor="middle" className="hp-cap">
                    손전등
                  </text>
                </g>
                <g transform="translate(185 56)">
                  <rect width="150" height="200" fill="#fff" stroke="#11111059" strokeWidth="1.5" />
                  <image href={asset("/parts/home/doorbell.png")} x="35" y="14" width="80" height="140" />
                  <text x="75" y="182" textAnchor="middle" className="hp-cap">
                    초인종
                  </text>
                </g>
                <g transform="translate(346 56)">
                  <rect width="150" height="200" fill="#fff" stroke="#11111059" strokeWidth="1.5" />
                  <image href={asset("/parts/home/robotvac.png")} x="8" y="40" width="134" height="100" />
                  <text x="75" y="182" textAnchor="middle" className="hp-cap">
                    로봇청소기
                  </text>
                </g>
              </g>
              <g style={on(2)}>
                <text x="24" y="34" className="hp-cap">
                  나사를 풀어 케이스를 열고 부품을 제자리에 넣습니다
                </text>
                <image href={asset("/parts/home/kit-tray.png")} x="10" y="60" width="500" height="170" />
                <g style={{ opacity: s === 2 ? 1 : 0, transition: s === 2 ? "opacity .6s 1.1s" : "opacity .2s" }}>
                  <rect x="0" y="50" width="520" height="190" fill="#fff" />
                  <image href={asset("/parts/home/kit-in.png")} x="10" y="100" width="500" height="93" />
                </g>
                <text x="24" y="290" className={small} fill="#656561">
                  BT1 건전지 9V / SW1 밀기 스위치 / R1 저항 470Ω / LED1
                </text>
              </g>
              <g style={on(3)}>
                <text x="24" y="34" className="hp-cap">
                  케이스를 닫고 스위치를 밀면 불이 켜집니다
                </text>
                <Beam id="hp-beam-hero" x={368} y={181} h={58} />
                <image href={asset("/parts/home/flashlight.png")} x="30" y="90" width="380" height="170" />
              </g>
            </g>
          )}
        </svg>
      </div>
      <div className="hp-steps">
        {TABS[tab].steps.map((t, i) => (
          <button key={`${tab}${t}`} type="button" className={i + 1 === s ? "on" : i + 1 < s ? "done" : ""} onClick={() => (setS(i + 1), setPi(0), restart())}>
            <i>{i + 1}</i>
            {t}
            {/* 지금 보는 장면이 넘어가기까지 남은 시간: 레몬 막대가 차오른다 */}
            {i + 1 === s && <span key={`${s}-${tick}-${pi}`} className="hp-bar" />}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── 단계마다 작은 체험 ── */

function CardsDemo() {
  const [flipped, setFlipped] = useState<number[]>([]);
  return (
    <div className="hp-card hp-demo">
      <p className="hp-demo-cap">카드를 눌러 기호로 넘겨 보십시오</p>
      <div className="hp-cards">
        {PARTS.map((p, i) => {
          const f = flipped.includes(i);
          return (
            <button key={p.n} type="button" className="hp-pc" aria-pressed={f} onClick={() => (sfx.click(), setFlipped(f ? flipped.filter((x) => x !== i) : [...flipped, i]))}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f ? <svg viewBox="0 0 64 64">{p.sym}</svg> : <img src={asset(`/parts/${p.img}.png`)} alt="" />}
              {f ? `${p.n} 기호` : p.n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const WIRES = ["M90 170 V60 H190", "M250 60 H300", "M380 60 H430 V140", "M430 210 V230 H90 V210"];
function WireDemo() {
  const [n, setN] = useState(0);
  const lit = n >= 4;
  return (
    <div className="hp-card hp-demo">
      <div className="hp-demo-cap">
        <span>{lit ? "닫힌 회로가 되어 LED가 켜졌습니다" : `전선 ${n}/4 연결`}</span>
        <button className="hp-btn" type="button" onClick={() => (sfx.click(), setN(lit ? 0 : n + 1))}>
          {lit ? "처음부터 다시" : "전선 하나 잇기"}
        </button>
      </div>
      <div className="hp-blueprint">
        <svg viewBox="0 0 520 260" role="img" aria-label="건전지, 스위치, 저항, LED를 전선으로 잇는 작업판">
          {WIRES.map((d, i) => (
            <path key={d} d={d} fill="none" stroke={i < n ? (i < 3 ? "#ef4444" : "#1e293b") : "#11111026"} strokeWidth={i < n ? 4 : 2} strokeDasharray={i < n ? undefined : "6 6"} />
          ))}
          {lit && <path className="hp-flow" d="M90 170 V60 H190 M250 60 H300 M380 60 H430 V140 M430 210 V230 H90 V210" fill="none" stroke="#ffcc33" strokeWidth="4" />}
          <image href={asset("/parts/battery_9v.png")} x="56" y="150" width="70" height="70" />
          <image href={asset("/parts/slideSwitch.png")} x="188" y="36" width="64" height="48" />
          <image href={asset("/parts/resistor.png")} x="296" y="34" width="88" height="52" />
          {lit && <circle cx="430" cy="160" r="34" fill="#f7f249" opacity=".6" />}
          <image href={asset(`/parts/${lit ? "led-on" : "led"}.png`)} x="404" y="130" width="52" height="84" />
          <g className={small}>
            <text x="44" y="236">BT1</text>
            <text x="204" y="104">SW1</text>
            <text x="330" y="104">R1</text>
            <text x="460" y="190">LED1</text>
          </g>
        </svg>
      </div>
    </div>
  );
}

function DiagramDemo() {
  const [closed, setClosed] = useState(false);
  return (
    <div className="hp-card hp-demo">
      <div className="hp-demo-cap">
        <span>{closed ? "접점이 닫혀 전류가 한 바퀴 돕니다" : "스위치가 열려 있습니다"}</span>
        <button className="hp-btn" type="button" aria-pressed={closed} onClick={() => (sfx.click(), setClosed(!closed))}>
          {closed ? "SW1 떼기" : "SW1 누르기"}
        </button>
      </div>
      <div className="hp-blueprint">
        <svg viewBox="0 0 520 240" role="img" aria-label="건전지, 스위치, 저항, 램프 기호로 그린 회로도">
          <g stroke={G} strokeWidth="3" fill="none">
            <path d="M80 200 V50 H180 M220 50 H290 M350 50 H440 V100 M440 150 V200 H80" />
            <path d="M64 116 h32 M72 130 h16" strokeWidth="4" />
            <path d={closed ? "M180 50 H220" : "M180 50 L214 30"} />
            <circle cx="180" cy="50" r="4" fill={G} />
            <circle cx="220" cy="50" r="4" fill={G} />
            <rect x="290" y="38" width="60" height="24" fill="#fff" />
            <circle cx="440" cy="125" r="22" fill={closed ? "#f7f249" : "#fff"} />
            <path d="M425 110 L455 140 M455 110 L425 140" />
          </g>
          {closed && <path className="hp-flow" d="M80 200 V50 H290 M350 50 H440 V100 M440 150 V200 H80" fill="none" stroke="#ffcc33" strokeWidth="4" />}
          <g className={small}>
            <text x="30" y="110">BT1</text>
            <text x="180" y="82">SW1</text>
            <text x="306" y="84">R1</text>
            <text x="474" y="130">L1</text>
          </g>
        </svg>
      </div>
    </div>
  );
}

/* 04: 손전등 하나로 순서를 저절로 보여 준다 */
const KIT = [
  { img: "flashlight", say: "손전등을 고릅니다", at: 0 },
  { img: "flashlight", say: "작업판에서 전선을 연결하고 동작을 확인합니다", at: 1 },
  { img: "kit-tray", say: "커버를 열고 부품을 제자리에 넣습니다", at: 2 },
  { img: "kit-in", say: "부품을 모두 넣었습니다", at: 2 },
];
const KIT_STEPS = ["제품 선택", "전선 배선하기", "커버 분리와 부품 넣기"];
function KitDemo() {
  const [k, setK] = useState(0);
  useEffect(() => {
    if (still()) return;
    const t = window.setInterval(() => setK((x) => (x + 1) % KIT.length), 2600);
    return () => window.clearInterval(t);
  }, []);
  const f = KIT[k];
  return (
    <div className="hp-card hp-demo">
      <div className="hp-demo-cap">
        <span>손전등</span>
        <span>{f.say}</span>
      </div>
      <div className="relative bg-white" style={{ aspectRatio: "500/190" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={f.img} src={asset(`/parts/home/${f.img}.png`)} alt="손전등" className="hp-fadein absolute inset-0 h-full w-full object-contain" />
      </div>
      <ol className="hp-mini">
        {KIT_STEPS.map((t, i) => (
          <li key={t} className={i <= f.at ? "on" : ""}>
            <span>
              <i>{String(i + 1).padStart(2, "0")}</i>
              <b />
            </span>
            {t}
          </li>
        ))}
      </ol>
    </div>
  );
}

function PowerDemo() {
  const [on, setOn] = useState(false);
  return (
    <div className="hp-card hp-demo">
      <div className="hp-demo-cap">
        <span>{on ? "손전등이 켜졌습니다. 처음에는 잠깐만 켜고 열을 확인하십시오." : "덮개를 닫고 나사를 다시 조였습니다"}</span>
        <button className="hp-btn hp-go" type="button" aria-pressed={on} onClick={() => (on ? sfx.off() : sfx.on(), setOn(!on))}>
          {on ? "전원 차단" : "전원 공급"}
        </button>
      </div>
      <div className="border border-line bg-white">
        <svg viewBox="0 0 520 220" role="img" aria-label="조립을 마친 손전등">
          <g style={{ opacity: on ? 1 : 0, transition: "opacity .4s" }}>
            <Beam id="hp-beam-pw" x={358} y={121} h={58} />
          </g>
          <image href={asset("/parts/home/flashlight.png")} x="20" y="30" width="380" height="170" />
        </svg>
      </div>
    </div>
  );
}

const LEADS: Record<number, string> = {
  1: "부품의 생김새와 전기 기호를 익힙니다.",
  2: "부품을 전선으로 이어 닫힌 회로를 만듭니다.",
  3: "표준 기호 도면을 읽고 전류 경로를 확인합니다.",
  4: "제품 선택, 전선 배선하기, 커버 분리와 부품 넣기를 차례로 합니다.",
  5: "덮개를 결합한 뒤 전원을 공급해 동작을 확인하고 실물 부품을 준비합니다.",
};
const DOES: Record<number, string[]> = {
  1: ["전체 부품을 3D로 돌려 보며 생김새를 익힙니다", "점선 원을 누르면 단자와 다리의 역할을 알려 줍니다", "부품마다 회로도에서 쓰는 기호를 함께 익힙니다"],
  2: ["부품만 놓인 작업판에서 단자끼리 전선으로 직접 연결합니다", "연결 가이드가 단계마다 연결됨, 미연결, 과전류를 알려 줍니다", "PB1을 누르면 실제로 계산한 전류가 흐릅니다"],
  3: ["부품 대신 표준 기호로 그린 회로도를 읽습니다", "스위치를 누르면 접점이 닫히고 전류 경로가 표시됩니다", "직렬, 병렬, 누름 버튼까지 순서대로 확인합니다"],
  4: ["손전등, 초인종, 로봇청소기 같은 생활 제품을 고릅니다", "작업판에서 제품 회로의 전선을 연결하고 동작을 확인합니다", "나사를 풀어 커버를 분리하고 전기 부품을 제자리에 끼워 넣습니다"],
  5: ["전선을 정리하고 덮개를 닫아 나사를 다시 조입니다", "전원 공급 버튼을 눌러 제품이 실제로 동작하는지 봅니다", "점검표를 모두 O로 채우면 장바구니에서 실물 부품을 준비합니다"],
};
const DEMO: Record<number, () => ReactNode> = { 1: CardsDemo, 2: WireDemo, 3: DiagramDemo, 4: KitDemo, 5: PowerDemo };

export default function Home() {
  const jump = () => (sfx.click(), document.getElementById("hp-steps-all")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  return (
    <div className="hp">
      {/* 첫 화면: 모눈종이 바탕 */}
      <section className="hp-hero-band">
        <WireBand bus={0} hero />
        <div className="hp-wrap hp-hero-grid">
          <div>
            <span className="v1-tag">vol.1 / 기초 회로 학습 시스템</span>
            <h1 className="hp-h1">
              만지면 켜지는
              <br />
              전기 실험실
            </h1>
            <p className="hp-lead">부품과 기호를 익히고, 회로를 이어 도면으로 읽은 뒤, 실제 제품 안에 넣어 켜 봅니다.</p>
            <div className="flex flex-wrap gap-3">
              <Link className="hp-btn hp-go hp-big" href={STEPS[0].href} onClick={() => sfx.click()}>
                1단계부터 시작하기
              </Link>
              <button className="hp-btn hp-big" type="button" onClick={jump}>
                전체 단계 둘러보기
              </button>
            </div>
          </div>
          <HeroStage />
        </div>
      </section>

      <section className="hp-band v1-ground-light" id="hp-steps-all">
        <WireBand bus={1} />
        <div className="hp-wrap">
          <h2 className="hp-h2">다섯 단계로 익힙니다</h2>
          <p className="hp-head-p">부품을 익히고, 회로를 잇고, 도면을 읽은 뒤, 실제 제품에 넣어 완성합니다. 단계마다 작게 미리 해 볼 수 있습니다.</p>
          <ol className="hp-stepper">
            {STEPS.map((st) => (
              <li key={st.no}>
                <a href={`#hp-s${st.no}`}>
                  <span className="r">
                    <span className="c">{String(st.no).padStart(2, "0")}</span>
                    <span className="t" />
                  </span>
                  <span className="g">{st.group}</span>
                  <span className="n">{st.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {STEPS.map((st, i) => {
        const Demo = DEMO[st.no];
        return (
          <section key={st.no} id={`hp-s${st.no}`} className={`hp-band ${i % 2 ? "v1-ground-light" : "v1-ground"}`}>
            <WireBand bus={st.no + 1} />
            <div className="hp-wrap hp-step">
              <div>
                <div className="hp-k">
                  <span className="hp-chip">{String(st.no).padStart(2, "0")}</span>
                  <span className="v1-tag">{st.group}</span>
                </div>
                <h2 className="hp-h2">{st.label}</h2>
                <p className="hp-lead" style={{ margin: "12px 0 0" }}>
                  {LEADS[st.no]}
                </p>
                <ul className="hp-does">
                  {DOES[st.no].map((t) => (
                    <li key={t}>
                      <Glossed text={t} />
                    </li>
                  ))}
                </ul>
                <Link href={st.href} className="hp-btn" onClick={() => sfx.click()}>
                  {st.no}단계 {st.label} 하러 가기 →
                </Link>
              </div>
              <Demo />
            </div>
          </section>
        );
      })}

      <section className="hp-band v1-ground-light">
        <WireBand bus={7} />
        <div className="hp-wrap">
          <div className="hp-k">
            <span className="hp-chip">추가</span>
            <span className="v1-tag">심화</span>
          </div>
          <h2 className="hp-h2">심화 과정과 기록</h2>
          <p className="hp-head-p">다섯 단계를 마친 뒤 실기 회로를 연습하거나 지금까지의 학습 기록을 확인합니다.</p>
          <div className="hp-extra">
            <Link href={EXTRA.href} onClick={() => sfx.click()}>
              <h3>실전 전기기능사</h3>
              <p>제어 접점, 시퀀스, 실무 도면을 연습합니다.</p>
            </Link>
            <Link href="/me" onClick={() => sfx.click()}>
              <h3>내 기록 보기</h3>
              <p>단계별 진행 상황과 직접 켜 본 회로, 확인한 위험을 모아 봅니다.</p>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

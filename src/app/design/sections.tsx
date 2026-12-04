"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_SETUP,
  OHM_OPTIONS,
  SCENARIOS,
  VOLT_OPTIONS,
  flowSpeed,
  fmtA,
  fmtV,
  fmtW,
  fmtmA,
  ohmLabel,
  simulate,
  step,
  type Issue,
  type Ohms,
  type Result,
  type Setup,
} from "./circuit";
import { sfx } from "./sound";
import { VOLTAIC_WIRE_ENGINE_V4, wireLayersForPath, type WireType } from "./wire";

import { v, btn, TONE_STRIP, TONE_INK, StatusStrip, Panel, Readout, PanelButton, PilotLamp, Seg, Bolts, PART_ICONS, PartIcon, PartImg, SheetFrame, SOUND_OF, LIBRARY, LIBRARY_COUNT, ToneIcon } from "./kit";

export const PartViewer3D = dynamic(() => import("./PartViewer3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">3D 부품 불러오는 중…</div>,
});

export const PrintAssembly3D = dynamic(() => import("./PrintAssembly3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-caption text-ink-3">받침판 불러오는 중…</div>,
});

export function Step({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={11} fill={v("primary")} />
      <text y={4} textAnchor="middle" fontSize="12" fontWeight={700} fill="#fff" className="num">
        {n}
      </text>
    </g>
  );
}

export function useCircuitLab(initial: Setup) {
  const [lab, setLab] = useState(() => ({ ...step(initial), pulse: 0 }));
  const update = (patch: Partial<Setup>, cue?: keyof typeof sfx) => {
    const next = step({ ...lab.setup, ...patch });
    const before = lab.issues[0];
    const top = next.issues[0];
    if (cue) sfx[cue]();
    const changed = before.code !== top.code;
    if (changed) setTimeout(() => sfx[SOUND_OF[top.level]](), cue ? 110 : 0);
    setLab({ ...next, pulse: changed && (top.level === "danger" || top.level === "warn") ? lab.pulse + 1 : lab.pulse });
  };
  const replace = (setup: Setup) => {
    const next = step(setup);
    sfx[SOUND_OF[next.issues[0].level]]();
    setLab({ ...next, pulse: lab.pulse + 1 });
  };
  return { ...lab, update, replace };
}

export function fixFor(issue: Issue, s: Setup): Partial<Setup> | null {
  switch (issue.code) {
    case "short":
      return { short: false };
    case "burned":
      return { burned: false };
    case "led-reverse":
    case "led-reverse-high":
      return { reversed: false };
    case "led-bright":
      return { resistor: biggerOhm(s.resistor) };
    case "lamp-bright":
    case "lamp-burn":
      return { volts: 3 };
    case "res-burn":
    case "res-hot":
      return { resistor: biggerOhm(s.resistor, 2) };
    case "too-weak":
      return { volts: 9 };
    case "stopped":
      return { power: true };
    case "switch-off":
      return { switchOn: true };
    case "dim":
      return { resistor: OHM_OPTIONS[Math.max(1, OHM_OPTIONS.indexOf(s.resistor) - 1)] };
    default:
      return null;
  }
}

export function ProblemTag({ x, y, tone, text, pulse }: { x: number; y: number; tone: "warn" | "danger"; text: string; pulse: number }) {
  const w = 18 + text.length * 12.5;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g key={pulse} className="v-nudge">
        <path d="M0 12 L10 5 V19 Z" fill={v(tone)} />
        <rect x={10} y={-2} width={w} height={28} rx={4} fill="#fff" stroke={v(tone)} strokeWidth={2} />
        <text x={10 + w / 2} y={17} textAnchor="middle" fontSize="13" fontWeight={700} fill={v(`${tone}-ink`)}>
          {text}
        </text>
      </g>
    </g>
  );
}

export const PRESET_EVENT = "voltaic:preset";

export function Board() {
  const lab = useCircuitLab(DEFAULT_SETUP);
  const { setup: s, result: r, issues, pulse, update } = lab;
  const [query, setQuery] = useState("");
  const [wireMode, setWireMode] = useState<"kec" | "state">("kec");
  const [focus, setFocus] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const replaceRef = useRef(lab.replace);
  replaceRef.current = lab.replace;
  useEffect(() => {
    const onPreset = (e: Event) => {
      replaceRef.current((e as CustomEvent<Setup>).detail);
      rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener(PRESET_EVENT, onPreset);
    return () => window.removeEventListener(PRESET_EVENT, onPreset);
  }, []);

  const top = issues[0];
  const fix = fixFor(top, s);
  const lamp = s.load === "lamp";
  const loadFlowing = r.iLoad > 1e-4;
  const danger = top.level === "danger";
  const flow = flowSpeed(r.iLoad);
  const shortFlow = flowSpeed(r.iShort);
  const resHot = r.pResistor > 0.25;
  // 부하 단자 자리 (LED는 아래 두 다리, 꼬마전구는 바닥 양옆)
  const [la, lc] = lamp ? [[548, 242], [614, 242]] : [[576, 236], [586, 232]];
  const resPart = s.resistor ? "M356 100 H446 M534 100" : "M356 100";
  void resPart;
  // 전선 구간: A 건전지+→스위치, B 스위치→저항, C 저항→부하, D 부하→건전지−
  const segs = {
    A: "M204 296 H270 V100 H318",
    B: s.resistor ? "M356 100 H446" : "M356 100 H534",
    C: `M534 100 H${la[0]} V${la[1]}`,
    D: `M${lc[0]} ${lc[1]} V340 H110 V296 H156`,
  } as const;
  const roles: Record<keyof typeof segs, WireType> = { A: "DC_PLUS", B: "DC_PLUS", C: "DC_PLUS", D: "DC_MINUS" };
  const ALL = ["A", "B", "C", "D", "battery", "switch", "resistor", "load", "short"];
  const HL: Record<string, string[]> = {
    short: ["short", "battery"],
    load: ["load", "C", "D"],
    resistor: ["resistor", "B", "C"],
    battery: ["battery", "A", "D"],
    switch: ["switch", "A", "B"],
    power: ALL,
  };
  const problem = top.level === "danger" || top.level === "warn";
  const hl = new Set(problem ? HL[top.target] : []);
  const focusOn = focus && problem;
  const op = (k: string) => (focusOn && !hl.has(k) ? 0.18 : 1);
  const FAULT = VOLTAIC_WIRE_ENGINE_V4.colors.FAULT;
  const flowPath = `M204 296 H270 V100 H${la[0]} V${la[1]} H${lc[0]} V340 H110 V296 H156`;
  const wireColor = loadFlowing ? (danger ? v("danger") : v("wire-done")) : v("wire");
  const tagAt: Record<string, [number, number]> = { battery: [232, 236], short: [214, 214], switch: [376, 72], resistor: [540, 66], load: [lamp ? 640 : 634, 112] };
  const showTag = (top.level === "danger" || top.level === "warn") && TAG_TEXT[top.code] && tagAt[top.target];
  const fixLabel = top.todo;
  /** 부품·조건을 바꾸면 실제처럼 전원부터 꺼진다. PB1을 눌러야 다시 흐른다. */
  const change = (patch: Partial<Setup>) => update({ ...patch, power: false }, s.power ? "off" : "click");

  return (
    <div ref={rootRef} className="grid scroll-mt-[var(--board-offset,24px)] gap-4 lg:grid-cols-[260px_1fr]">
      {/* 부품 목록 */}
      <aside className="flex flex-col rounded-md border border-line bg-surface">
        <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
          <span className="text-body font-bold">부품</span>
          <span className="num text-caption text-ink-3">{LIBRARY_COUNT}개</span>
        </div>
        <div className="p-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="부품 이름 찾기"
            className="h-9 w-full rounded-sm border border-line-strong bg-surface-sunken px-3 text-body outline-none placeholder:text-ink-disabled focus:border-primary"
          />
        </div>
        <div className="flex max-h-[640px] flex-col gap-3 overflow-y-auto px-3 pb-3">
          {LIBRARY.map((g) => {
            const items = g.items.filter(([, n]) => n.includes(query.trim()));
            if (!items.length) return null;
            return (
              <div key={g.group}>
                <p className="mb-1.5 px-1 text-caption font-semibold text-ink-3">{g.group}</p>
                <ul className="flex flex-col gap-1">
                  {items.map(([e, n, d]) => (
                    <li key={n}>
                      <button className="flex w-full items-center gap-2.5 rounded-sm border border-transparent px-1.5 py-1.5 text-left transition hover:border-primary-hover hover:bg-primary-soft">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                          <PartIcon id={e} size={36} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-body font-semibold">{n}</span>
                          <span className="block truncate text-caption text-ink-3">{d}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </aside>

      {/* 회로 작업판 */}
      <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="text-body font-bold">회로 작업판</span>
            <span className={`rounded-sm px-2 py-0.5 text-caption font-bold ${s.power ? "bg-ok-soft text-ok-ink" : "bg-surface-sunken text-ink-3"}`}>{s.power ? "운전 중" : "정지"}</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-end gap-3 rounded-md border border-line bg-surface-sunken px-3 py-2">
              <PanelButton code="PB1" label="실행" color="green" pressed={s.power} onClick={() => update({ power: true }, s.power ? "press" : "on")} />
              <PanelButton code="PB2" label="정지" color="red" pressed={!s.power} onClick={() => update({ power: false }, s.power ? "off" : "press")} />
              <span className="mx-1 h-12 w-px bg-line-strong" />
              <PilotLamp code="RL" label="운전" color="red" on={s.power} />
              <PilotLamp code="GL" label="정지" color="green" on={!s.power} />
            </div>
            <button className={`${btn.secondary} v-press hidden sm:inline-flex`} onClick={() => lab.replace(DEFAULT_SETUP)}>
              처음 상태로
            </button>
          </div>
        </div>

        <StatusStrip
          tone={top.level}
          title={top.title}
          hint={top.why}
          pulse={pulse}
          onCause={problem ? () => setFocus((f) => !f) : undefined}
          causeOn={focusOn}
          action={
            fix && top.level !== "ok" ? (
              <button onClick={() => update(fix, "click")} className={`${top.level === "danger" ? btn.danger : btn.secondary} v-press h-8 shrink-0 px-3 text-caption`}>
                {fixLabel}
              </button>
            ) : null
          }
        />

        <div className="blueprint relative">
          <svg viewBox="0 0 760 390" className="h-auto w-full select-none">
            <defs>
              <radialGradient id="led-glow">
                <stop offset="0" stopColor={lamp ? "#ffd36b" : "#ff5a4a"} stopOpacity="0.6" />
                <stop offset="1" stopColor={lamp ? "#ffd36b" : "#ff5a4a"} stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heat-glow">
                <stop offset="0" stopColor="#ff7a1a" stopOpacity="0.75" />
                <stop offset="1" stopColor="#ff7a1a" stopOpacity="0" />
              </radialGradient>
            </defs>
            <SheetFrame w={760} h={390} cols={8} rows={4} no="VOL-001" name="손전등" />

            {(Object.keys(segs) as (keyof typeof segs)[]).map((k) => {
              const d = segs[k];
              const fault = top.level === "danger" && hl.has(k);
              const caution = top.level === "warn" && hl.has(k);
              const base = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
              return (
                <g key={k + (loadFlowing ? "on" : "off")} opacity={op(k)} style={{ transition: "opacity 0.25s" }} className={loadFlowing ? "v-power" : ""}>
                  {caution && <path d={d} {...base} stroke={v("warn")} strokeWidth={12} className="v-caution" />}
                  {wireMode === "state" ? (
                    <path d={d} {...base} stroke={wireColor} strokeWidth={loadFlowing ? 4 : 3} />
                  ) : fault ? (
                    <path d={d} {...base} stroke={FAULT} strokeWidth={5} className="v-fault" />
                  ) : (
                    wireLayersForPath(d, roles[k], "thin", 1.6).map((l, i) => (
                      <path key={i} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeDasharray={l.strokeDasharray} strokeLinecap={l.strokeLinecap} strokeLinejoin={l.strokeLinejoin} />
                    ))
                  )}
                </g>
              );
            })}
            {loadFlowing && <Bolts key={`${flow.dur.toFixed(2)}-${flow.count}`} d={flowPath} dur={flow.dur} count={flow.count} />}

            {/* 합선 전선 */}
            {s.short && (
              <>
                {/* 합선: 둥근 고리 대신 직각 점퍼선, 건전지에서 열기가 위로 피어오름 */}
                <rect x={146} y={262} width={68} height={70} rx={8} fill={v("danger")} opacity={0.14} className="v-heat" />
                <path d="M204 296 V250 H156 V296" fill="none" stroke={wireMode === "kec" ? FAULT : v("danger")} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" className={wireMode === "kec" ? "v-fault" : ""} />
                <Bolts key={`s${shortFlow.dur.toFixed(2)}`} d="M204 296 V250 H156 V296" dur={shortFlow.dur * 0.6} count={4} />
                <HeatWaves x={180} y={240} />
              </>
            )}

            {/* 건전지 */}
            <g key={`b${s.short ? pulse : 0}`} className={s.short ? "v-nudge" : ""} opacity={op("battery")}>
              <PartImg id="battery_9v" cx={180} cy={290} size={100} />
            </g>
            <text x={212} y={286} fontSize="15" fontWeight={700} fill={v("ink-2")} className="num">+</text>
            <text x={140} y={286} fontSize="15" fontWeight={700} fill={v("ink-2")} className="num">−</text>

            {/* 스위치: 그림을 눌러 켜고 끄기 */}
            <g role="button" aria-label={`스위치 ${s.switchOn ? "끄기" : "켜기"}`} className="cursor-pointer" opacity={op("switch")} onClick={() => update({ switchOn: !s.switchOn }, "click")}>
              <rect x={298} y={62} width={78} height={98} rx={6} fill="transparent" className="hover:fill-primary-soft/60" stroke="transparent" />
              <PartImg id="slideSwitch" cx={337} cy={100} size={72} />
              <g transform="translate(317 134)">
                <rect width={40} height={18} rx={9} fill={s.switchOn ? v("primary") : v("line-strong")} className="v-knob" />
                <circle cx={9} cy={9} r={6.5} fill="#fff" className="v-knob" style={{ transform: `translateX(${s.switchOn ? 22 : 0}px)` }} />
              </g>
            </g>

            {/* 저항: 눌러서 값 바꾸기 */}
            <g opacity={op("resistor")}>
              {resHot && <circle cx={490} cy={100} r={r.pResistor > 0.5 ? 44 : 32} fill="url(#heat-glow)" className="v-heat" />}
              {s.resistor ? (
                <PartImg id="resistor-side" cx={490} cy={100} size={100} />
              ) : (
                <>
                  <rect x={462} y={88} width={56} height={24} rx={12} fill="none" stroke={v("warn")} strokeWidth={1.5} strokeDasharray="4 3" />
                </>
              )}
            </g>

            {/* 부하: LED 또는 꼬마전구 (그림은 보기 전용, 바꾸기는 아래 실험 조건에서) */}
            {loadFlowing && <circle cx={581} cy={lamp ? 196 : 172} r={22 + 34 * Math.min(1.3, r.brightness)} fill="url(#led-glow)" opacity={Math.min(1, 0.35 + r.brightness * 0.65) * op("load")} />}
            <g opacity={op("load")}>
              <g
                key={`l${top.target === "load" ? pulse : 0}`}
                className={top.target === "load" && (top.level === "danger" || top.level === "warn") ? "v-nudge" : ""}
                style={{ filter: s.burned ? "grayscale(1) brightness(0.45)" : undefined }}
              >
                {lamp ? (
                  <PartImg id={loadFlowing && r.brightness > 0.05 ? "lamp-on" : "lamp"} cx={581} cy={214} size={96} />
                ) : (
                  <g transform={s.reversed ? "translate(1161 0) scale(-1 1)" : undefined}>
                    <PartImg id={loadFlowing && r.brightness > 0.05 ? "led-on" : "led"} cx={580} cy={201} size={110} />
                  </g>
                )}
              </g>
              {s.burned &&
                [0, 0.7, 1.4].map((d) => (
                  <circle key={d} cx={578 + d * 4} cy={lamp ? 176 : 160} r={7} fill="#7d8796" className="v-smoke" style={{ animationDelay: `${d}s` }} />
                ))}
            </g>
            {!lamp && (
              <>
                <text x={s.reversed ? 588 : 566} y={262} fontSize="12" fontWeight={700} fill={v("ink-3")} className="num" textAnchor="middle">+</text>
                <text x={s.reversed ? 566 : 594} y={262} fontSize="12" fontWeight={700} fill={v("ink-3")} className="num" textAnchor="middle">−</text>
              </>
            )}

            {loadFlowing && (
              <>
                <BoltMark x={204} y={296} size={0.9} />
                <BoltMark x={la[0]} y={la[1]} size={0.9} />
              </>
            )}

            {[
              [180, 356, `건전지 ${s.volts}V`, "middle"],
              [337, 178, "스위치", "middle"],
              [490, 152, s.resistor ? `저항 ${ohmLabel(s.resistor)}` : "저항 없음", "middle"],
              [lamp ? 632 : 612, 228, lamp ? "꼬마전구" : s.reversed ? "LED / 거꾸로" : "LED", "start"],
            ].map(([x, y, t, a]) => (
              <text key={String(a) + String(x)} x={Number(x)} y={Number(y)} textAnchor={a as "start" | "middle"} fontSize="14" fontWeight={600} fill={v("ink")}>
                {t}
              </text>
            ))}
            <g opacity={focusOn ? 0.25 : 1}>
            <Step x={270} y={200} n={1} />
            <Step x={337} y={50} n={2} />
            <Step x={490} y={50} n={3} />
            <Step x={lamp ? 648 : 624} y={lamp ? 176 : 160} n={4} />
            <Step x={380} y={340} n={5} />
            </g>

            {showTag && <ProblemTag x={tagAt[top.target][0]} y={tagAt[top.target][1]} tone={top.level as "warn" | "danger"} text={TAG_TEXT[top.code]} pulse={pulse} />}
          </svg>
          <p className="pointer-events-none absolute bottom-[7%] left-[4%] hidden rounded-sm bg-surface/90 px-2 py-1 text-caption text-ink-3 md:block">
            스위치 손잡이를 눌러 켜고 꺼 보십시오
          </p>
        </div>

        {/* 실험 조건 */}
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3 border-t border-line bg-surface-sunken px-4 py-3">
          <Seg label="건전지" value={s.volts} options={VOLT_OPTIONS.map((o) => o.v)} onChange={(x) => change({ volts: x })} render={(x) => `${x}V`} />
          <Seg label="저항" value={s.resistor} options={OHM_OPTIONS} onChange={(x) => change({ resistor: x })} render={ohmLabel} />
          <Seg label="빛 내는 부품" value={s.load} options={["led", "lamp"] as const} onChange={(x) => change({ load: x, burned: false, reversed: false })} render={(x) => (x === "led" ? "LED" : "꼬마전구")} />
          {!lamp && <Seg label="LED 방향" value={s.reversed ? "rev" : "fwd"} options={["fwd", "rev"] as const} onChange={(x) => change({ reversed: x === "rev" })} render={(x) => (x === "fwd" ? "바르게" : "거꾸로")} />}
          <Seg label="합선 전선" value={s.short ? "on" : "off"} options={["off", "on"] as const} onChange={(x) => change({ short: x === "on" })} render={(x) => (x === "off" ? "없음" : "있음")} />
          <Seg label="전선 색" value={wireMode} options={["kec", "state"] as const} onChange={(x) => { sfx.click(); setWireMode(x); }} render={(x) => (x === "kec" ? "KEC 규격" : "이전 방식")} />
          {s.burned && (
            <button onClick={() => change({ burned: false })} className={`${btn.secondary} v-press h-8 px-3 text-caption`}>
              새 {lamp ? "꼬마전구" : "LED"}로 바꾸기
            </button>
          )}
        </div>

        {/* 측정값: 자리와 단위를 맞춘 숫자 칸 */}
        <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
          <Readout name="미는 힘" unitName="전압" value={r.vTerminal.toFixed(2)} unit="V" tip="건전지가 지금 미는 세기" />
          <Readout
            name="흐르는 양"
            unitName="전류"
            value={(s.short ? r.current : r.iLoad) >= 1 ? (s.short ? r.current : r.iLoad).toFixed(2) : ((s.short ? r.current : r.iLoad) * 1000).toFixed(1)}
            unit={(s.short ? r.current : r.iLoad) >= 1 ? "A" : "mA"}
            tip={s.short ? "합선 때문에 건전지에서 쏟아지는 양" : `${lamp ? "꼬마전구" : "LED"}에 흐르는 양 / 알맞은 양 ${lamp ? "300" : "20"}mA`}
            active
            tone={s.short || r.iLoad > 0.05 ? "danger" : r.iLoad > (lamp ? 0.33 : 0.03) ? "warn" : undefined}
          />
          <Readout name="밝기" unitName="빛" value={String(Math.round(r.brightness * 100))} unit="%" tip="알맞게 켜졌을 때가 100%" tone={r.brightness > 1.2 ? "warn" : undefined} />
          <Readout name="저항 열" unitName="전력" value={r.pResistor.toFixed(2)} unit="W" tip="저항이 견디는 건 0.25W까지" tone={r.pResistor > 0.5 ? "danger" : r.pResistor > 0.25 ? "warn" : undefined} />
        </div>
      </div>
    </div>
  );
}

export const JOURNEY = [
  ["배우기", "개념을 하나씩"],
  ["연습", "직접 만들어 보기"],
  ["실무 회로도", "현장 도면 읽기"],
  ["부품 주문", "필요한 것만 사기"],
  ["3D 결합", "받침판에 끼워 보기"],
  ["위험 테스트", "실수를 먼저 겪기"],
  ["VR 실습", "실제처럼 만들기"],
] as const;

export function Journey() {
  return (
    <ol className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-4 lg:grid-cols-7">
      {JOURNEY.map(([title, sub], i) => {
        const last = i === JOURNEY.length - 1;
        return (
          <li key={title} className="relative">
            <div className="flex items-center">
              <span
                className={`num flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-caption font-bold ${
                  last ? "border-primary bg-primary text-white" : "border-line-strong bg-surface text-ink-2"
                }`}
              >
                {i + 1}
              </span>
              {!last && <span className="ml-2 hidden h-0.5 flex-1 bg-line-strong lg:block" />}
            </div>
            <p className={`mt-2.5 text-body font-bold ${last ? "text-primary" : ""}`}>{title}</p>
            <p className="text-caption text-ink-3">{sub}</p>
          </li>
        );
      })}
    </ol>
  );
}

export function Learning() {
  const steps = ["완성 그림 보기", "따라 만들기", "알아보기", "실험하기", "퀴즈"];
  const [picked, setPicked] = useState<number | null>(1);
  const options = [
    { t: "건전지 + 쪽만 이으면 됩니다", ok: false },
    { t: "한 바퀴 빙 둘러 이어져야 합니다", ok: true },
    { t: "전선이 길수록 잘 흐릅니다", ok: false },
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="수업 진행 표시">
        <p className="text-caption text-ink-3">3번째 수업</p>
        <p className="text-title font-bold">전자레인지 속 불빛</p>
        <ol className="mt-4 grid grid-cols-5 gap-1">
          {steps.map((st, i) => (
            <li key={st} className="flex flex-col gap-1.5">
              <span className={`h-1.5 rounded-full ${i < 2 ? "bg-ok" : i === 2 ? "bg-primary" : "bg-line"}`} />
              <span className={`text-caption ${i === 2 ? "font-bold text-primary" : i < 2 ? "text-ok-ink" : "text-ink-3"}`}>
                {i < 2 ? "✓ " : ""}
                {st}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-5 rounded-md border border-line bg-surface-sunken p-4">
          <p className="text-lead font-bold">저항은 오르막길입니다</p>
          <p className="mt-1 text-body text-ink-2">전선은 평평한 길이라 전기가 쉽게 지나갑니다. 저항은 오르막이라 전기가 덜 흐릅니다.</p>
        </div>
      </Panel>
      <Panel title="퀴즈 (고르면 바로 알려 줌)">
        <p className="text-lead font-bold">전기가 흐르려면 길이 어떻게 되어야 하시겠습니까?</p>
        <div className="mt-3 flex flex-col gap-2">
          {options.map((o, i) => {
            const chosen = picked === i;
            return (
              <button
                key={o.t}
                onClick={() => setPicked(i)}
                className={`flex items-center justify-between rounded-md border-2 px-4 py-3 text-left text-body font-semibold transition ${
                  chosen ? (o.ok ? "border-ok bg-ok-soft text-ok-ink" : "border-danger bg-danger-soft text-danger-ink") : "border-line bg-surface hover:border-primary-hover"
                }`}
              >
                {o.t}
                {chosen && <span className="text-caption font-bold">{o.ok ? "정답" : "다시 골라 보십시오"}</span>}
              </button>
            );
          })}
        </div>
        {picked !== null && options[picked].ok && <p className="mt-3 text-body text-ok-ink">맞습니다. 한 바퀴 이어진 길을 ‘회로’라고 합니다. +15점</p>}
      </Panel>
    </div>
  );
}

export const PARTS = [
  { id: "battery_9v", name: "건전지 9V", spec: "네모난 건전지 1개", need: 1, price: 1500 },
  { id: "slideSwitch", name: "밀기 스위치", spec: "밀어서 켜고 끄는 것", need: 1, price: 300 },
  { id: "resistor", name: "저항 470Ω", spec: "LED를 지켜 주는 부품 / 10개 묶음", need: 1, price: 500 },
  { id: "led", name: "LED 빨강", spec: "5mm / 10개 묶음", need: 1, price: 1000 },
  { id: "breadboard_link", name: "점퍼 전선", spec: "꽂기만 하면 되는 전선 / 20개", need: 1, price: 3000 },
  { id: "breadboard", name: "브레드보드", spec: "납땜 없이 꽂는 판", need: 1, price: 2500 },
];
export function Order() {
  const [qty, setQty] = useState(() => PARTS.map((p) => p.need));
  const total = PARTS.reduce((sum, p, i) => sum + p.price * qty[i], 0);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="grid gap-3 sm:grid-cols-2">
        {PARTS.map((p, i) => (
          <div key={p.name} className="flex gap-3 rounded-md border border-line bg-surface p-3">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
              <PartIcon id={p.id} size={56} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body font-bold">{p.name}</p>
              <p className="text-caption text-ink-3">{p.spec}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="num text-body font-semibold">{won(p.price)}</span>
                <span className="inline-flex items-center rounded-sm border border-line-strong">
                  <button onClick={() => setQty((q) => q.map((n, k) => (k === i ? Math.max(0, n - 1) : n)))} className="h-7 w-7 text-ink-2 hover:bg-surface-sunken">
                    −
                  </button>
                  <span className="num w-7 text-center text-body font-semibold">{qty[i]}</span>
                  <button onClick={() => setQty((q) => q.map((n, k) => (k === i ? n + 1 : n)))} className="h-7 w-7 text-ink-2 hover:bg-surface-sunken">
                    +
                  </button>
                </span>
              </div>
              <p className="mt-1 text-caption text-ok-ink">✓ 이 회로에 {p.need}개 필요</p>
            </div>
          </div>
        ))}
      </div>
      <div className="h-fit rounded-md border border-line bg-surface">
        <div className="border-b border-line px-4 py-2.5 text-body font-semibold">손전등 회로 준비물</div>
        <ul className="divide-y divide-line px-4">
          {PARTS.map((p, i) =>
            qty[i] ? (
              <li key={p.name} className="flex justify-between py-2 text-body">
                <span className="text-ink-2">
                  {p.name} <span className="num text-ink-3">× {qty[i]}</span>
                </span>
                <span className="num">{won(p.price * qty[i])}</span>
              </li>
            ) : null,
          )}
        </ul>
        <div className="flex items-baseline justify-between border-t border-line-strong px-4 py-3">
          <span className="text-body font-semibold">합계</span>
          <span className="num text-title font-bold">{won(total)}</span>
        </div>
        <div className="flex flex-col gap-2 px-4 pb-4">
          <button className={btn.primary}>쇼핑몰에서 한 번에 찾기</button>
          <button className={btn.secondary}>준비물 목록 PDF로 저장</button>
        </div>
      </div>
    </div>
  );
}

export const SYMBOLS = [
  { name: "건전지", code: "BT", mean: "전기를 밀어 보내는 통. 긴 쪽이 +", art: "battery", id: "battery_9v" },
  { name: "스위치", code: "SW", mean: "길을 열고 닫는 문", art: "switch", id: "slideSwitch" },
  { name: "저항", code: "R", mean: "전기가 덜 흐르게 막는 부품", art: "resistor", id: "resistor" },
  { name: "꼬마전구", code: "L", mean: "전기를 받으면 빛납니다", art: "lamp", id: "lamp" },
  { name: "LED", code: "LED", mean: "한쪽으로만 전기를 받아 빛납니다", art: "led", id: "led" },
] as const;

export function Sym({ kind }: { kind: (typeof SYMBOLS)[number]["art"] }) {
  const st = { stroke: v("ink"), strokeWidth: 2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 64 32" className="h-8 w-16">
      {kind === "battery" && (
        <g {...st}>
          <path d="M4 16 H26 M38 16 H60" />
          <path d="M26 6 V26" />
          <path d="M34 11 V21" strokeWidth={4} />
        </g>
      )}
      {kind === "switch" && (
        <g {...st}>
          <path d="M4 16 H20 M44 16 H60 M22 15 L42 6" />
          <circle cx="20" cy="16" r="2.5" fill={v("surface")} />
          <circle cx="44" cy="16" r="2.5" fill={v("surface")} />
        </g>
      )}
      {kind === "lamp" && (
        <g {...st}>
          <path d="M4 16 H22 M42 16 H60" />
          <circle cx="32" cy="16" r="10" fill={v("surface")} />
          <path d="M25 9 L39 23 M39 9 L25 23" strokeWidth={1.5} />
        </g>
      )}
      {kind === "resistor" && <path {...st} d="M4 16 H16 L20 8 L26 24 L32 8 L38 24 L44 8 L48 16 H60" />}
      {kind === "led" && (
        <g {...st}>
          <path d="M4 16 H24 M40 16 H60" />
          <path d="M24 7 V25 L40 16 Z" fill={v("surface")} />
          <path d="M40 7 V25" />
          <path d="M44 6 L50 0 M48 10 L54 4" stroke={v("flow-ink")} strokeWidth={1.5} />
        </g>
      )}
    </svg>
  );
}

export function Schematic() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="grid gap-px overflow-hidden rounded-md border border-line-strong bg-line-strong sm:grid-cols-2">
        <div className="blueprint">
          <p className="border-b border-line bg-surface px-3 py-2 text-caption font-semibold text-ink-3">실물 그림</p>
          <svg viewBox="0 0 300 200" className="h-auto w-full">
            <path d="M92 150 H120 V50 H150 M186 50 H220 V96 M220 148 V178 H40 V150 H50" fill="none" stroke={v("wire-done")} strokeWidth={3} strokeLinejoin="round" />
            <PartImg id="battery_9v" cx={70} cy={146} size={72} />
            <PartImg id="slideSwitch" cx={168} cy={50} size={52} />
            <PartImg id="lamp-on" cx={220} cy={122} size={64} />
          </svg>
        </div>
        <div className="bg-surface">
          <p className="border-b border-line px-3 py-2 text-caption font-semibold text-ink-3">회로도 / 현장에서 쓰는 그림</p>
          <svg viewBox="0 0 300 200" className="h-auto w-full bg-surface">
            <g stroke={v("ink")} strokeWidth={2} fill="none" strokeLinecap="round">
              <path d="M60 150 V50 H130 M170 50 H240 V90 M240 120 V160 H60 V160" />
              <path d="M44 128 H76" />
              <path d="M52 138 H68" strokeWidth={4} />
              <path d="M60 128 V150 M60 138 V160" />
              <path d="M132 50 L166 38" />
              <circle cx="130" cy="50" r="3" fill="#fff" />
              <circle cx="170" cy="50" r="3" fill="#fff" />
              <circle cx="240" cy="105" r="13" fill="#fff" />
              <path d="M231 96 L249 114 M249 96 L231 114" strokeWidth={1.5} />
            </g>
            {[
              [86, 138, "건전지", "BT1", "start"],
              [150, 28, "스위치", "SW1", "middle"],
              [222, 110, "꼬마전구", "L1", "end"],
            ].map(([x, y, n, c, anchor]) => (
              <text key={String(c)} x={Number(x)} y={Number(y)} textAnchor={anchor as "start" | "middle" | "end"} fontSize="12" fontWeight={700} fill={v("ink")}>
                {n} <tspan className="num" fontWeight={400} fill={v("ink-3")}>{c}</tspan>
              </text>
            ))}
          </svg>
        </div>
      </div>
      <Panel title="기호 읽는 법">
        <ul className="divide-y divide-line">
          {SYMBOLS.map((sy) => (
            <li key={sy.name} className="flex items-center gap-3 py-2.5">
              <PartIcon id={sy.id} size={40} />
              <span className="text-ink-disabled">→</span>
              <Sym kind={sy.art} />
              <div className="min-w-0">
                <p className="text-body font-bold">
                  {sy.name} <span className="num text-caption font-normal text-ink-3">{sy.code}</span>
                </p>
                <p className="text-caption text-ink-2">{sy.mean}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-caption text-ink-3">회로도 위 영어 기호(BT1, SW1)는 부품 번호입니다. 한글 이름을 먼저, 번호는 작게 같이 씁니다.</p>
      </Panel>
    </div>
  );
}

export const MODELS = PART_ICONS.filter(([id]) => id !== "battery_3v");

export function Assembly() {
  const [model, setModel] = useState<string>("led");
  const [spin, setSpin] = useState(true);
  const current = MODELS.find(([id]) => id === model)!;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <span className="text-body font-bold">
            부품 보기 <span className="font-normal text-ink-3">{current[1]}</span>
          </span>
          <button
            onClick={() => setSpin((s) => !s)}
            className={`h-8 rounded-sm border px-2.5 text-caption font-semibold transition ${spin ? "border-primary bg-primary-soft text-primary" : "border-line text-ink-2 hover:border-primary-hover"}`}
          >
            저절로 돌기 {spin ? "켜짐" : "꺼짐"}
          </button>
        </div>
        <div className="h-[380px]">
          <PartViewer3D id={model} autoRotate={spin} />
        </div>
        <p className="border-t border-line px-4 py-2 text-caption text-ink-3">끌어서 돌리고, 휠로 확대합니다. VR 실험실에서 쓰는 모델과 같은 파일입니다.</p>
      </div>
      <div className="rounded-md border border-line bg-surface">
        <div className="flex items-baseline justify-between border-b border-line px-4 py-2.5">
          <span className="text-body font-bold">부품 고르기</span>
          <span className="num text-caption text-ink-3">{MODELS.length}개</span>
        </div>
        <div className="grid max-h-[416px] grid-cols-3 gap-1.5 overflow-y-auto p-2.5 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
          {MODELS.map(([id, name]) => (
            <button
              key={id}
              onClick={() => setModel(id)}
              className={`flex flex-col items-center gap-1 rounded-sm border px-1 pb-1.5 pt-1 text-[11px] font-semibold leading-tight transition ${
                id === model ? "border-primary bg-primary-soft text-primary" : "border-transparent text-ink-2 hover:border-primary-hover hover:bg-surface-sunken"
              }`}
            >
              <PartIcon id={id} size={48} />
              {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export const PRINT_STEPS = [
  { title: "받침판 확인", hint: "출력한 받침판의 홈 네 곳을 확인합니다." },
  { title: "건전지 넣기", hint: "+ 단자가 오른쪽을 보게 눕혀 넣습니다." },
  { title: "스위치 끼우기", hint: "꺼짐 쪽으로 밀어 둔 채 끼웁니다." },
  { title: "저항 올리기", hint: "받침 두 개 위에 걸쳐 올립니다. 방향은 상관없습니다." },
  { title: "LED 꽂기", hint: "긴 다리(+)가 저항 쪽을 보게 꽂습니다." },
  { title: "전선 잇기", hint: "+ 에서 출발해 한 바퀴 돌아 − 로 옵니다." },
  { title: "켜서 검사", hint: "실수를 넣어 보고 위험한지 확인합니다. 통과하면 VR로 갑니다." },
];

export function PrintBuild({ onDone, finalHint, real }: { onDone?: () => void; finalHint?: string; real?: boolean } = {}) {
  const lab = useCircuitLab(DEFAULT_SETUP);
  const { setup: cs, result: cr, issues: ci, update: setCheck } = lab;
  const [step, setStep] = useState(0);
  const [exploded, setExploded] = useState(false);
  const [auto, setAuto] = useState(false);
  const last = PRINT_STEPS.length - 1;
  useEffect(() => {
    if (!auto || step >= last) return;
    const t = setTimeout(() => setStep((s) => Math.min(last, s + 1)), 1700);
    return () => clearTimeout(t);
  }, [auto, step, last]);
  const playing = auto && step < last;
  const go = (n: number) => {
    setAuto(false);
    setStep(Math.max(0, Math.min(last, n)));
  };
  useEffect(() => {
    if (step === last) onDone?.();
  }, [step, last, onDone]);
  const cur = step === last && finalHint ? { ...PRINT_STEPS[step], hint: finalHint } : PRINT_STEPS[step];
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <span className="text-body font-bold">
            받침판에 끼우기 <span className="font-normal text-ink-3">손전등</span>
          </span>
          <span className="num rounded-sm bg-surface-sunken px-2 py-0.5 text-caption text-ink-3">PLA 출력물 / 124 × 74 mm</span>
        </div>
        <div className={`border-l-4 px-4 py-2 text-body ${step === last ? "border-ok bg-ok-soft" : "border-primary bg-primary-soft"}`}>
          <b className={step === last ? "text-ok-ink" : "text-primary"}>
            {step + 1}. {cur.title}
          </b>{" "}
          <span className="text-ink-2">{cur.hint}</span>
        </div>
        <div className="h-[420px]">
          <PrintAssembly3D
            step={step}
            exploded={exploded}
            faults={{
              reversed: cs.reversed,
              noResistor: cs.resistor === 0,
              short: cs.short,
              burned: cs.burned,
              brightness: cr.brightness,
              hotResistor: cr.pResistor > 0.25,
              hotBattery: cs.short,
            }}
          />
        </div>
      </div>
      <div className="flex flex-col rounded-md border border-line bg-surface">
        <div className="flex items-baseline justify-between border-b border-line px-4 py-2.5">
          <span className="text-body font-bold">끼우는 순서</span>
          <span className="num text-caption text-ink-3">
            {step + 1} / {PRINT_STEPS.length}
          </span>
        </div>
        {step === last ? (
          <div className="flex flex-1 flex-col gap-3 p-3">
            <p className="text-body font-bold">켜서 검사하기</p>
            <p className="-mt-2 text-caption text-ink-3">{real ? "잘못 끼웠을 때 받침판에서 무슨 일이 생기는지 확인합니다. " : "실수를 일부러 넣어 보고, 받침판에서 무슨 일이 생기는지 확인합니다. "}{real ? "통과하면 실제로 끼워도 좋습니다." : "통과하면 VR 시연이 열립니다."}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              <Seg label="건전지" value={cs.volts} options={[3, 9, 12] as const} onChange={(x) => setCheck({ volts: x }, "click")} render={(x) => `${x}V`} />
              <Seg label="저항" value={cs.resistor ? "on" : "off"} options={["on", "off"] as const} onChange={(x) => setCheck({ resistor: x === "on" ? 470 : 0 }, "click")} render={(x) => (x === "on" ? "470Ω" : "빼기")} />
              <Seg label="LED" value={cs.reversed ? "rev" : "fwd"} options={["fwd", "rev"] as const} onChange={(x) => setCheck({ reversed: x === "rev" }, "click")} render={(x) => (x === "fwd" ? "바르게" : "거꾸로")} />
              <Seg label="합선 전선" value={cs.short ? "on" : "off"} options={["off", "on"] as const} onChange={(x) => setCheck({ short: x === "on" }, "click")} render={(x) => (x === "off" ? "없음" : "있음")} />
            </div>
            <ul key={lab.pulse} className="flex flex-col gap-1.5">
              {ci.map((i) => (
                <li key={i.code} className={`flex gap-2 rounded-sm border-l-4 px-2.5 py-2 ${TONE_STRIP[i.level]} ${i.level === "danger" || i.level === "warn" ? "v-strip-in" : ""}`}>
                  <ToneIcon tone={i.level} size={18} />
                  <span className="min-w-0 text-caption">
                    <b className={`block text-body ${TONE_INK[i.level]}`}>{i.title}</b>
                    <span className="text-ink-2">{i.why}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="num grid grid-cols-3 gap-px overflow-hidden rounded-sm border border-line bg-line text-center">
              {[
                ["미는 힘", cr.vTerminal.toFixed(2), "V"],
                ["흐르는 양", cs.short ? cr.current.toFixed(2) : (cr.iLoad * 1000).toFixed(1), cs.short ? "A" : "mA"],
                ["밝기", String(Math.round(cr.brightness * 100)), "%"],
              ].map(([k, n, u]) => (
                <div key={k} className="bg-surface px-2 py-1.5">
                  <p className="font-sans text-caption text-ink-3">{k}</p>
                  <p className="text-lead font-semibold tabular-nums">
                    {n}
                    <span className="ml-0.5 text-caption text-ink-3">{u}</span>
                  </p>
                </div>
              ))}
            </div>
            {cs.burned && (
              <button onClick={() => setCheck({ burned: false }, "press")} className={`${btn.secondary} v-press`}>
                새 LED로 바꾸기
              </button>
            )}
            <button className={`${ci[0].level === "ok" ? btn.primary : btn.disabled} v-press mt-auto`} disabled={ci[0].level !== "ok"}>
              {ci[0].level === "ok" ? (real ? "통과. 이대로 끼우면 안전합니다" : "통과. VR에서 시연하기") : real ? "문제를 고치면 통과입니다" : "문제를 고치면 VR 시연이 열립니다"}
            </button>
          </div>
        ) : (
        <ol className="flex flex-1 flex-col gap-0.5 p-2">
          {PRINT_STEPS.map((st, i) => {
            const state = i < step ? "done" : i === step ? "now" : "todo";
            return (
              <li key={st.title}>
                <button
                  onClick={() => go(i)}
                  className={`flex w-full items-center gap-3 rounded-sm px-2 py-1.5 text-left transition ${state === "now" ? "bg-primary-soft" : "hover:bg-surface-sunken"}`}
                >
                  <span
                    className={`num flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-caption font-bold ${
                      state === "done" ? "bg-ok text-white" : state === "now" ? "bg-primary text-white" : "border border-line-strong text-ink-3"
                    }`}
                  >
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <span className={`text-body ${state === "now" ? "font-bold text-primary" : state === "done" ? "text-ink-2" : "text-ink-3"}`}>{st.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        )}
        <div className="flex flex-col gap-2 border-t border-line p-3">
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => go(step - 1)} disabled={step === 0} className={step === 0 ? btn.disabled : btn.secondary}>
              이전
            </button>
            <button onClick={() => go(step + 1)} disabled={step === last} className={step === last ? btn.disabled : btn.primary}>
              다음
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                if (step >= last) setStep(0);
                setAuto((a) => !a || step >= last);
              }}
              className={`${btn.ghost} flex-1`}
            >
              {playing ? "멈추기" : "처음부터 저절로"}
            </button>
            <button onClick={() => setExploded((e) => !e)} className={`${exploded ? btn.primary : btn.ghost} flex-1`}>
              띄워서 보기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Gauge({ level }: { level: number }) {
  // level 0~100
  return (
    <div>
      <div className="relative flex h-2.5 overflow-hidden rounded-full">
        <span className="flex-1 bg-ok" />
        <span className="flex-1 bg-warn" />
        <span className="flex-1 bg-danger" />
      </div>
      <div className="relative h-3">
        <span className="absolute -top-1 h-0 w-0 -translate-x-1/2 border-x-[6px] border-b-[8px] border-x-transparent border-b-ink" style={{ left: `${level}%` }} />
      </div>
      <div className="flex justify-between text-caption text-ink-3">
        <span>안전</span>
        <span>주의</span>
        <span>위험</span>
      </div>
    </div>
  );
}

export function measure(id: string, r: Result): { value: string; limit: string; ratio: number } {
  switch (id) {
    case "short":
      return { value: `${fmtA(r.iShort)} 흐름`, limit: "보통은 0.02A", ratio: r.iShort / 1 };
    case "no-resistor":
      return { value: `${fmtA(r.iLoad)} 흐름`, limit: "LED 알맞은 양 20mA", ratio: r.iLoad / 0.02 };
    case "led-reverse":
      return { value: `거꾸로 ${fmtV(r.vLoad)}`, limit: "견디는 건 5V까지", ratio: r.vLoad / 5 };
    case "lamp-over":
      return { value: `${fmtV(r.vLoad)} 걸림`, limit: "꼬마전구는 3V", ratio: r.vLoad / 3 };
    case "res-hot":
      return { value: `${fmtW(r.pResistor)} 열`, limit: "견디는 건 0.25W", ratio: r.pResistor / 0.25 };
    case "led-bright":
      return { value: `${fmtmA(r.iLoad)} 흐름`, limit: "LED 알맞은 양 20mA", ratio: r.iLoad / 0.02 };
    default:
      return { value: "220V", limit: "몸에 위험한 건 30V부터", ratio: 220 / 30 };
  }
}

export function Danger({ onTry }: { onTry?: (id: string) => void } = {}) {
  const tryIt = (setup: Setup, id: string) => {
    sfx.press();
    window.dispatchEvent(new CustomEvent(PRESET_EVENT, { detail: setup }));
    onTry?.(id);
  };
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {SCENARIOS.map((d) => {
        const m = measure(d.id, simulate(d.setup ?? DEFAULT_SETUP));
        // 진단이 '위험'이면 아주 위험, '경고'면 주의. 게이지는 한계와 견준 정도.
        const severe = d.setup ? step(d.setup).issues[0].level === "danger" : true;
        const level = Math.max(levelOf(m.ratio), severe ? 86 : 0);
        return (
          <div key={d.id} className="flex flex-col rounded-md border border-line bg-surface">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <p className="flex items-center gap-2.5 text-lead font-bold">
                <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-surface-sunken">
                  <PartIcon id={d.part} size={36} />
                </span>
                {d.title}
              </p>
              <span className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-caption font-bold ${severe ? "bg-danger-soft text-danger-ink" : "bg-warn-soft text-warn-ink"}`}>
                <ToneIcon tone={severe ? "danger" : "warn"} size={12} />
                {severe ? "아주 위험" : "주의"}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-3 px-4 py-3">
              <p className="text-body text-ink-2">
                <b className="text-ink">해 볼 실수</b> / {d.how}
              </p>
              <div className="flex items-baseline justify-between gap-2 rounded-sm bg-surface-sunken px-3 py-2">
                <span className={`num text-lead font-semibold tabular-nums ${severe ? "text-danger-ink" : "text-warn-ink"}`}>{m.value}</span>
                <span className="text-caption text-ink-3">{m.limit}</span>
              </div>
              <Gauge level={level} />
              <p className="text-body text-ink-2">
                <b className="text-ink">실제였다면</b> / {d.real}
              </p>
              <p className="text-body text-ok-ink">
                <b>안전하게</b> / {d.fix}
              </p>
            </div>
            <div className="border-t border-line px-4 py-3">
              {d.setup ? (
                <button onClick={() => tryIt(d.setup!, d.id)} className={`${btn.secondary} v-press w-full`}>
                  작업판에서 해 보기
                </button>
              ) : (
                <button className={`${btn.disabled} w-full`} disabled>
                  VR에서만 해 볼 수 있습니다
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function VrReady() {
  const items = [
    { t: "수업 5개 끝내기", done: 5, of: 5 },
    { t: "연습 회로 3개 직접 만들기", done: 3, of: 3 },
    { t: "위험 테스트 4가지 해 보기", done: 2, of: 4 },
    { t: "3D 부품 결합 1번 해 보기", done: 0, of: 1 },
  ];
  const left = items.filter((i) => i.done < i.of).length;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Panel title="VR 실험실에 들어가기 전에">
        <ul className="flex flex-col gap-3">
          {items.map((i) => {
            const ok = i.done >= i.of;
            return (
              <li key={i.t}>
                <div className="flex items-center justify-between text-body">
                  <span className={`flex items-center gap-2 ${ok ? "text-ink-2" : "font-semibold text-ink"}`}>
                    <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${ok ? "bg-ok text-white" : "border border-line-strong"}`}>{ok ? "✓" : ""}</span>
                    {i.t}
                  </span>
                  <span className="num text-caption text-ink-3">
                    {i.done} / {i.of}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className={`h-full ${ok ? "bg-ok" : "bg-primary"}`} style={{ width: `${(i.done / i.of) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>
      <div className="flex flex-col justify-between gap-4 rounded-md border border-line bg-surface p-5">
        <div>
          <p className="text-title font-bold">거의 다 왔습니다</p>
          <p className="mt-1 text-body text-ink-2">{left}가지만 더 하면 VR 실험실 문이 열립니다. 위험한 실수는 여기서 먼저 겪어 보고 들어갑니다.</p>
        </div>
        <button className={`${btn.disabled} w-full`} disabled>
          VR 실험실 들어가기 / {left}개 남음
        </button>
      </div>
    </div>
  );
}

export function BoltMark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M2.5 -12 L-7.5 2 H-1 L-2.5 12 L7.5 -2 H1 Z" fill={v("flow")} stroke={v("flow-ink")} strokeWidth={1.4} strokeLinejoin="round">
        <animate attributeName="opacity" values="1;0.55;1" dur="0.9s" repeatCount="indefinite" />
      </path>
    </g>
  );
}

export const biggerOhm = (r: Ohms, steps = 1): Ohms => {
  const i = OHM_OPTIONS.indexOf(r);
  return OHM_OPTIONS[Math.min(OHM_OPTIONS.length - 1, Math.max(i, 0) + steps)];
};

export const TAG_TEXT: Record<string, string> = {
  short: "합선.",
  burned: "탔습니다",
  "led-reverse": "거꾸로입니다",
  "led-reverse-high": "거꾸로 / 위험",
  "led-bright": "너무 밝습니다",
  "lamp-bright": "너무 밝습니다",
  "res-burn": "타려고 합니다",
  "res-hot": "뜨겁습니다",
  "too-weak": "힘이 모자랍니다",
};

export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export const levelOf = (ratio: number) => Math.max(8, Math.min(100, Math.round(50 + 25 * Math.log2(Math.max(ratio, 0.1)))));

/** 뜨거워지는 부품 위로 올라가는 열기 세 줄 */
export function HeatWaves({ x, y }: { x: number; y: number }) {
  return (
    <g className="pointer-events-none" stroke={v("danger")} strokeWidth={2.5} fill="none" strokeLinecap="round">
      {[-14, 0, 14].map((dx, i) => (
        <path key={dx} d={`M${x + dx} ${y} q6 -7 0 -14 q-6 -7 0 -14`} className="v-heatwave" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
    </g>
  );
}

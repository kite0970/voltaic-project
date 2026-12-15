"use client";

/** 디자인 시스템 공용 부품: /design 과 사이트 페이지가 함께 쓴다. */

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { asset } from "@/lib/asset";
import {
  type Level,
} from "./circuit";
import { sfx, soundStore } from "./sound";
import { type FPart, type FType } from "./freeCircuit";
import { DEVICES, Q01, SOCKET_ROWS, validateExam, type Device, type PinRole } from "./exam/exam";
import { CHECKS, SEQ_START, evaluate, observed, settle, type SeqOut, type SeqState } from "./exam/sequence";
import { VOLTAIC_WIRE_ENGINE_V4 } from "./wire";


export const PART_ICONS = [
  ["battery_9v", "건전지 9V"],
  ["battery_3v", "건전지 묶음"],
  ["slideSwitch", "밀기 스위치"],
  ["toggleSwitch", "젖히기 스위치"],
  ["pushButton_tactile", "누름 버튼"],
  ["pushButton_22mm", "PB 누름 버튼"],
  ["resistor", "저항"],
  ["potentiometer", "가변 저항"],
  ["led", "LED"],
  ["lamp", "꼬마전구"],
  ["pilotLamp", "표시등"],
  ["buzzer", "부저"],
  ["dcMotor", "모터"],
  ["servo", "서보 모터"],
  ["diode", "다이오드"],
  ["capacitor", "콘덴서"],
  ["cds", "빛 센서"],
  ["fuse", "퓨즈"],
  ["breaker", "차단기"],
  ["emergencyStop", "비상 정지"],
  ["voltmeter", "전압계"],
  ["ammeter", "전류계"],
  ["breadboard", "브레드보드"],
  ["breadboard_link", "점퍼 전선"],
] as const;

export function ToneIcon({ tone, size = 20 }: { tone: Level; size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden className="shrink-0">
      {tone === "ok" && (
        <>
          <circle cx="10" cy="10" r="9" fill={v("ok")} />
          <path d="M5.8 10.3 L8.6 13 L14.2 7.2" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {tone === "warn" && (
        <>
          <path d="M10 1.8 L18.6 17 a1 1 0 0 1 -0.9 1.5 H2.3 a1 1 0 0 1 -0.9 -1.5 Z" fill={v("warn")} strokeLinejoin="round" />
          <path d="M10 7.2 V11.6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="10" cy="14.9" r="1.3" fill="#fff" />
        </>
      )}
      {tone === "danger" && (
        <>
          <path d="M6.3 1 H13.7 L19 6.3 V13.7 L13.7 19 H6.3 L1 13.7 V6.3 Z" fill={v("danger")} />
          <path d="M6.8 6.8 L13.2 13.2 M13.2 6.8 L6.8 13.2" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {tone === "info" && (
        <>
          <circle cx="10" cy="10" r="9" fill={v("primary")} />
          <circle cx="10" cy="6" r="1.3" fill="#fff" />
          <path d="M10 9 V14.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function PartIcon({ id, size = 40, lit = false, className = "" }: { id: string; size?: number; lit?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={asset(`/parts/${id}${lit ? "-on" : ""}.png`)}
      alt=""
      width={size}
      height={size}
      draggable={false}
      className={`shrink-0 select-none object-contain ${className}`}
      style={lit ? { filter: "drop-shadow(0 0 6px rgb(255 70 50 / 0.75))" } : undefined}
    />
  );
}

export function PartImg({ id, cx, cy, size }: { id: string; cx: number; cy: number; size: number }) {
  return <image href={asset(`/parts/${id}.png`)} x={cx - size / 2} y={cy - size / 2} width={size} height={size} />;
}

export function SoundToggle({ iconOnly = false }: { iconOnly?: boolean } = {}) {
  const muted = useSyncExternalStore(soundStore.subscribe, soundStore.get, soundStore.getServer);
  return (
    <button
      onClick={soundStore.toggle}
      className={`v-press inline-flex items-center gap-2 rounded-sm border text-caption font-semibold ${iconOnly ? "h-9 w-9 justify-center" : "h-8 px-3"} ${muted ? "border-line text-ink-3" : "border-primary bg-primary-soft text-primary"}`}
      aria-pressed={!muted}
      aria-label={muted ? "효과음 켜기" : "효과음 끄기"}
      title={muted ? "효과음 켜기" : "효과음 끄기"}
    >
      <svg viewBox="0 0 16 16" width={iconOnly ? 17 : 14} height={iconOnly ? 17 : 14} aria-hidden>
        <path d="M2 6 H5 L9 2.5 V13.5 L5 10 H2 Z" fill="currentColor" />
        {muted ? <path d="M11 6 L15 10 M15 6 L11 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /> : <path d="M11.2 5.2 a4 4 0 0 1 0 5.6 M13 3.5 a6.5 6.5 0 0 1 0 9" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />}
      </svg>
      {!iconOnly && <>효과음 {muted ? "꺼짐" : "켜짐"}</>}
    </button>
  );
}

export function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
      <rect x="0.5" y="0.5" width="27" height="27" rx="4" fill="var(--color-primary)" />
      <path d="M7 9 H14 V19 H21" stroke="var(--color-flow)" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
      <circle cx="7" cy="9" r="2" fill="#fff" />
      <circle cx="21" cy="19" r="2" fill="#fff" />
    </svg>
  );
}

export const v = (name: string) => `var(--color-${name})`;

export function Bolts({ d, dur = 1.6, count = 3 }: { d: string; dur?: number; count?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <>
      <path id={id} d={d} fill="none" stroke="none" />
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d="M1.5 -8 L-5 1.5 H-0.5 L-1.5 8 L5 -1.5 H0.5 Z" fill={v("flow")} stroke={v("flow-ink")} strokeWidth={1.1} strokeLinejoin="round">
          <animateMotion dur={`${dur}s`} begin={`${(-i * dur) / count}s`} repeatCount="indefinite">
            <mpath href={`#${id}`} />
          </animateMotion>
        </path>
      ))}
    </>
  );
}

export const TONE_STRIP: Record<Level, string> = { ok: "border-ok bg-ok-soft", warn: "border-warn bg-warn-soft", danger: "border-danger bg-danger-soft", info: "border-primary bg-primary-soft" };
export const TONE_INK: Record<Level, string> = { ok: "text-ok-ink", warn: "text-warn-ink", danger: "text-danger-ink", info: "text-primary" };

export function StatusStrip({ tone, title, hint, action, pulse, onCause, causeOn }: { tone: Level; title: string; hint: string; action?: React.ReactNode; pulse?: number; onCause?: () => void; causeOn?: boolean }) {
  return (
    <div key={pulse} className={`flex items-center gap-3 border-l-4 px-4 py-2.5 ${TONE_STRIP[tone]} ${pulse ? "v-strip-in" : ""}`}>
      <span className={tone === "danger" || tone === "warn" ? "v-nudge" : ""}>
        <ToneIcon tone={tone} />
      </span>
      {onCause ? (
        <button onClick={onCause} aria-pressed={causeOn} className={`min-w-0 flex-1 text-left text-body font-semibold ${TONE_INK[tone]}`} title="누르면 문제 구간만 보입니다">
          <span className="underline decoration-dotted decoration-2 underline-offset-4">{title}</span> <span className="font-normal text-ink-2">{hint}</span>
          <span className={`ml-2 inline-flex rounded-sm border px-1.5 text-caption font-semibold ${causeOn ? "border-primary bg-primary text-white" : "border-line-strong bg-surface text-ink-2"}`}>
            {causeOn ? "전체 보기" : "원인 보기"}
          </span>
        </button>
      ) : (
        <p className={`min-w-0 flex-1 text-body font-semibold ${TONE_INK[tone]}`}>
          {title} <span className="font-normal text-ink-2">{hint}</span>
        </p>
      )}
      {action}
    </div>
  );
}

/* 디자인 시스템 .btn: 높이 44px, 14px 굵게. 작은 버튼(.btn-sm)은 36px. */
export const btnBase = "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-4 text-body font-bold transition active:translate-y-px disabled:pointer-events-none";
const primaryLook = "border-[1.5px] border-ink bg-accent text-ink shadow-[2px_2px_0_#111110] hover:bg-accent-hover active:shadow-none";
export const btn = {
  primary: `${btnBase} ${primaryLook}`,
  /** 학습 시작, 들어가기처럼 화면의 첫 행동 하나에만 쓰는 큰 버튼 (56px, 디자인 시스템 버튼에 크기만 더함) */
  start: `inline-flex min-h-14 items-center justify-center gap-2.5 rounded-sm px-7 text-[17px] font-bold transition active:translate-y-px ${primaryLook}`,
  secondary: `${btnBase} border-[1.5px] border-ink bg-surface text-ink hover:bg-surface-sunken`,
  ghost: `${btnBase} text-ink-2 hover:bg-primary-soft hover:text-primary`,
  danger: `${btnBase} border border-danger bg-surface text-danger-ink hover:bg-danger-soft`,
  disabled: `${btnBase} bg-surface-sunken text-ink-disabled`,
};

export function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-line bg-surface">
      <div className="border-b border-line px-4 py-2.5 text-body font-semibold">{title}</div>
      <div className="p-4">{children}</div>
    </div>
  );
}

export function Readout({ name, unitName, value, unit, tip, active, tone }: { name: string; unitName: string; value: string; unit: string; tip: string; active?: boolean; tone?: Level }) {
  const valueInk = tone === "danger" ? "text-danger-ink" : tone === "warn" ? "text-warn-ink" : "text-ink";
  return (
    <div className={`relative bg-surface px-3 py-3 ${active ? "bg-primary-soft/50" : ""}`}>
      {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-primary" />}
      <p className="flex items-baseline gap-1 text-caption">
        <span className="font-semibold text-ink-2">{name}</span>
        <span className="text-ink-3">{unitName}</span>
        {tone && tone !== "ok" && tone !== "info" && (
          <span className="ml-auto">
            <ToneIcon tone={tone} size={14} />
          </span>
        )}
      </p>
      <p className={`num mt-1.5 text-[26px] font-semibold leading-none tracking-tight tabular-nums ${valueInk}`}>
        {value}
        <span className="ml-1 text-body font-medium text-ink-3">{unit}</span>
      </p>
      <p className="mt-1.5 text-caption leading-4 text-ink-3">{tip}</p>
    </div>
  );
}

export function Diagnostic({ tone, what, why, todo, onTodo }: { tone: Level; what: string; why: string; todo: string; onTodo?: () => void }) {
  const border = { danger: "border-danger", warn: "border-warn", ok: "border-ok", info: "border-primary" }[tone];
  const head = { danger: "bg-danger-soft text-danger-ink", warn: "bg-warn-soft text-warn-ink", ok: "bg-ok-soft text-ok-ink", info: "bg-primary-soft text-primary" }[tone];
  return (
    <div className={`flex flex-col overflow-hidden rounded-md border-2 bg-surface ${border}`}>
      <div className={`flex items-center gap-2 px-4 py-3 ${head}`}>
        <ToneIcon tone={tone} />
        <p className="text-lead font-bold">{what}</p>
      </div>
      <div className="flex-1 px-4 py-3">
        <p className="text-caption font-semibold text-ink-3">왜 그렇습니까?</p>
        <p className="mt-1 text-body text-ink-2">{why}</p>
      </div>
      <div className="border-t border-line px-4 py-3">
        <p className="mb-2 text-caption font-semibold text-ink-3">이렇게 해 보십시오</p>
        <button onClick={onTodo} className={`${btn.primary} v-press w-full`}>
          {todo}
        </button>
      </div>
    </div>
  );
}

export const LIBRARY: { group: string; items: [string, string, string][] }[] = [
  {
    group: "전원",
    items: [
      ["battery_9v", "건전지 9V", "전기를 밀어 보냅니다"],
      ["battery_3v", "건전지 묶음", "AA 두 개를 이어 3V"],
    ],
  },
  {
    group: "누르고 켜기",
    items: [
      ["slideSwitch", "밀기 스위치", "밀어서 켜고 끕니다"],
      ["toggleSwitch", "젖히기 스위치", "손잡이를 젖혀 켭니다"],
      ["pushButton_tactile", "누름 버튼", "누르는 동안만 이어집니다"],
      ["pushButton_22mm", "PB 누름 버튼", "제어반의 실행, 정지 버튼"],
    ],
  },
  {
    group: "빛, 소리, 움직임",
    items: [
      ["led", "LED", "한쪽으로만 받아 빛납니다"],
      ["lamp", "꼬마전구", "전기를 받으면 빛납니다"],
      ["pilotLamp", "표시등", "운전, 정지를 알려 줍니다"],
      ["buzzer", "부저", "삐 소리를 냅니다"],
      ["dcMotor", "모터", "빙글빙글 돕니다"],
    ],
  },
  {
    group: "지켜 주기",
    items: [
      ["resistor", "저항", "전기가 덜 흐르게 막습니다"],
      ["potentiometer", "가변 저항", "돌려서 세기를 바꿉니다"],
      ["fuse", "퓨즈", "너무 많이 흐르면 끊어집니다"],
      ["diode", "다이오드", "한쪽으로만 보냅니다"],
    ],
  },
  {
    group: "재 보기",
    items: [
      ["voltmeter", "전압계", "미는 힘을 잽니다"],
      ["ammeter", "전류계", "흐르는 양을 잽니다"],
    ],
  },
];
export const LIBRARY_COUNT = LIBRARY.reduce((n, g) => n + g.items.length, 0);

export function PanelButton({ code, label, color, onClick, pressed }: { code: string; label: string; color: "green" | "red"; onClick(): void; pressed: boolean }) {
  const face = color === "green" ? "#1f9d55" : "#d93636";
  return (
    <button onClick={onClick} className="v-press group flex flex-col items-center gap-1" aria-label={label ? `${code} ${label}` : code}>
      <span className="relative flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#c9d1dc] bg-[#e9edf2] shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)]">
        <span
          className={`h-7 w-7 rounded-full transition ${pressed ? "translate-y-px scale-95" : "group-hover:brightness-110"}`}
          style={{ background: face, boxShadow: pressed ? "inset 0 2px 3px rgb(0 0 0 / 0.35)" : "inset 0 -3px 0 rgb(0 0 0 / 0.25)" }}
        />
      </span>
      <span className="text-[12px] font-bold leading-none text-ink">{code}</span>
      {label && <span className="text-[11px] leading-none text-ink-3">{label}</span>}
    </button>
  );
}

export function PilotLamp({ code, label, color, on }: { code: string; label: string; color: "red" | "green" | "yellow"; on: boolean }) {
  const lit = color === "red" ? "#ff4d4d" : color === "yellow" ? "#ffd23f" : "#2ecc71";
  const dim = color === "red" ? "#7a3434" : color === "yellow" ? "#7a6a2a" : "#2f6b48";
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#c9d1dc] bg-[#2b3a55]">
        <span
          className="h-7 w-7 rounded-full transition"
          style={{ background: on ? lit : dim, boxShadow: on ? `0 0 14px ${lit}, inset 0 -2px 3px rgb(0 0 0 / 0.2)` : "inset 0 2px 3px rgb(0 0 0 / 0.4)" }}
        />
      </span>
      <span className="text-[12px] font-bold leading-none text-ink">{code}</span>
      {label && <span className="text-[11px] leading-none text-ink-3">{label}</span>}
    </div>
  );
}

/** 회로 속 LED가 켜졌는지 보여 주는 표시등. PB 버튼과 같은 회색 테두리 안에 유리알처럼 빛나는 빨간 알 */
export function LedIndicator({ code, on }: { code: string; on: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1" role="status" aria-label={`${code} ${on ? "켜짐" : "꺼짐"}`}>
      <span className="relative flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#c9d1dc] bg-[#e9edf2] shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)]">
        <span
          className="relative h-7 w-7 rounded-full transition-[background,box-shadow] duration-200"
          style={{
            background: on ? "radial-gradient(circle at 35% 30%, #ffd1d1 0%, #ff4d4d 38%, #d61f1f 100%)" : "radial-gradient(circle at 35% 30%, #c98a8a 0%, #8a3a3a 45%, #5a2222 100%)",
            boxShadow: on ? "0 0 16px 3px rgb(255 77 77 / 0.65), inset 0 -3px 0 rgb(0 0 0 / 0.2)" : "inset 0 -3px 0 rgb(0 0 0 / 0.3)",
          }}
        >
          <span className="absolute left-[6px] top-[4px] h-2 w-2.5 rounded-full bg-white/70 blur-[0.5px]" />
        </span>
      </span>
      <span className="text-[12px] font-bold leading-none text-ink">{code}</span>
      <span className="text-[11px] leading-none text-ink-3">{on ? "켜짐" : "꺼짐"}</span>
    </div>
  );
}

/** Volume. 1 4종 기하학 상태 아이콘: 성공 원, 경고 삼각형, 위험 팔각형, 정보 원 (색과 모양을 함께 쓴다) */
export function StatusIcon({ level, size = 18 }: { level: Level; size?: number }) {
  if (level === "ok")
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden>
        <circle cx="10" cy="10" r="8.5" stroke="#66CC66" strokeWidth="2" />
        <path d="M6.2 10.3L8.8 12.9L14 7.5" stroke="#66CC66" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (level === "warn")
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path d="M10 2.5L18 16.8H2L10 2.5Z" stroke="#FF9933" strokeWidth="2" strokeLinejoin="round" />
        <path d="M10 7.6V11.6" stroke="#FF9933" strokeWidth="2" strokeLinecap="round" />
        <circle cx="10" cy="14.3" r="1.1" fill="#FF9933" />
      </svg>
    );
  if (level === "danger")
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden>
        <polygon points="6.4,2 13.6,2 18,6.4 18,13.6 13.6,18 6.4,18 2,13.6 2,6.4" stroke="#FF3333" strokeWidth="2" strokeLinejoin="round" />
        <path d="M7.2 7.2L12.8 12.8M12.8 7.2L7.2 12.8" stroke="#FF3333" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden>
      <circle cx="10" cy="10" r="8.5" stroke="#111315" strokeWidth="2" />
      <circle cx="10" cy="6.6" r="1.1" fill="#111315" />
      <path d="M10 9.4V14" stroke="#111315" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const DIAG_HEAD: Record<Level, string> = {
  danger: "border-danger bg-danger-soft text-danger-ink",
  warn: "border-warn bg-warn-soft text-warn-ink",
  ok: "border-ok bg-ok-soft text-ok-ink",
  info: "border-line-strong bg-surface-sunken text-ink",
};

/** Volume. 1 진단 카드: 색 머리(아이콘과 제목), 원인 설명, 아래 조치 버튼 */
export function DiagCard({ level, title, why, todo, action }: { level: Level; title: string; why: string; todo?: string; action?: React.ReactNode }) {
  return (
    <article className="flex flex-col border-[1.5px] border-ink bg-surface">
      <div className={`flex items-center gap-2 border-b-[1.5px] px-4 py-3 text-body font-bold ${DIAG_HEAD[level]}`}>
        <StatusIcon level={level} />
        {title}
      </div>
      <div className="flex-1 px-4 py-3">
        <p className="num text-[11px] font-bold tracking-[0.04em] text-ink-3">{level === "ok" ? "RESULT" : "CAUSE"} / 진단 설명</p>
        <p className="mt-1.5 text-caption leading-5 text-ink-2">{why}</p>
        {todo && <p className="mt-2 text-caption font-bold text-ink">해결 방법: {todo}</p>}
      </div>
      {action && <div className="border-t border-line bg-surface-sunken px-4 py-3">{action}</div>}
    </article>
  );
}

export const SOUND_OF: Record<Level, keyof typeof sfx> = { danger: "danger", warn: "warn", ok: "ok", info: "off" };

export function Seg<T extends string | number>({ label, value, options, onChange, render }: { label: string; value: T; options: readonly T[]; onChange(v: T): void; render?: (v: T) => React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-caption font-semibold text-ink-3">{label}</span>
      <div className="inline-flex overflow-hidden rounded-sm border border-line-strong bg-surface">
        {options.map((o) => (
          <button
            key={String(o)}
            onClick={() => onChange(o)}
            className={`v-press h-8 border-l border-line px-2.5 text-caption font-semibold first:border-l-0 ${o === value ? "bg-primary text-white" : "text-ink-2 hover:bg-primary-soft"}`}
          >
            {render ? render(o) : String(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

export const FREE_PALETTE: { type: FType; img: string; desc: string }[] = [
  { type: "battery", img: "battery_9v", desc: "9V / 왼쪽이 −, 오른쪽이 +" },
  { type: "switch", img: "slideSwitch", desc: "손잡이를 눌러 켜고 끕니다" },
  { type: "resistor", img: "resistor", desc: "전기가 덜 흐르게 막습니다" },
  { type: "led", img: "led", desc: "왼쪽이 +(긴 다리)" },
  { type: "lamp", img: "lamp", desc: "3V 0.3A" },
  { type: "push", img: "pushButton_tactile", desc: "누르는 동안만 이어집니다" },
  { type: "buzzer", img: "buzzer", desc: "왼쪽이 + / 전기를 받으면 삐" },
  { type: "motor", img: "dcMotor", desc: "전기를 받으면 돕니다" },
];

const BATTERY_IMG: Record<number, string> = { 1.5: "battery_1_5v", 3: "battery_3v", 6: "battery_6v", 9: "battery_9v" };

export const imgOf = (p: FPart, lit: boolean) =>
  p.look && !(lit && (p.type === "led" || p.type === "lamp"))
    ? p.look
    : p.type === "fuse"
      ? "fuse"
      : p.type === "diode"
        ? "diode"
        : p.type === "ammeter"
          ? "ammeter"
          : p.type === "cds"
            ? "cds"
            : p.type === "capacitor"
              ? "capacitor"
              : p.type === "relay"
                ? "relay"
                : p.type === "servo"
                  ? "servo"
                  : p.type === "battery"
    ? (BATTERY_IMG[p.volts ?? 9] ?? "battery_9v")
    : p.type === "switch"
      ? "slideSwitch"
      : p.type === "resistor"
        ? "resistor-side"
        : p.type === "led"
          ? lit
            ? "led-on"
            : "led"
          : p.type === "push"
            ? "pushButton_tactile"
            : p.type === "buzzer"
              ? "buzzer"
              : p.type === "motor"
                ? "dcMotor"
                : lit
                  ? "lamp-on"
                  : "lamp";

export const ROLE_STYLE: Record<PinRole, { fill: string; stroke: string; name: string; text?: string }> = {
  L1: { fill: "var(--color-kec-l1)", stroke: "var(--color-kec-l1)", name: "주회로 L1 (갈색)", text: "#fff" },
  L2: { fill: "var(--color-kec-l2)", stroke: "var(--color-kec-l2)", name: "주회로 L2 (흑색)", text: "#fff" },
  L3: { fill: "var(--color-kec-l3)", stroke: "var(--color-kec-l3)", name: "주회로 L3 (회색)", text: "#111110" },
  coil: { fill: "var(--color-primary)", stroke: "var(--color-primary)", name: "코일, 전원", text: "#fff" },
  com: { fill: "#fff", stroke: "var(--color-ink-2)", name: "공통(COM)" },
  no: { fill: "var(--color-ok-soft)", stroke: "var(--color-ok)", name: "a접점 (평소 열림)" },
  nc: { fill: "var(--color-warn-soft)", stroke: "var(--color-warn)", name: "b접점 (평소 닫힘)" },
  electrode: { fill: "#e0f2fe", stroke: "var(--color-kec-n)", name: "전극봉" },
  spare: { fill: "var(--color-surface-sunken)", stroke: "var(--color-line-strong)", name: "쓰지 않음" },
};

export function SocketPins({ device, hover, onHover }: { device: Device; hover: number | null; onHover(n: number | null): void }) {
  const rows = SOCKET_ROWS[device.socket];
  const cols = rows[0].length;
  const gap = 56;
  const w = cols * gap + 48;
  const pinOf = (n: number) => device.pins.find((p) => p.n === n);
  return (
    <svg viewBox={`0 0 ${w} 190`} className="h-auto w-full max-w-[420px]">
      <rect x={8} y={8} width={w - 16} height={174} rx={8} fill="#2b3240" />
      <rect x={18} y={18} width={w - 36} height={154} rx={6} fill="#353d4d" />
      <text x={w / 2} y={98} textAnchor="middle" fontSize="11" fontWeight={700} fill="#9aa6b8" className="num">
        {device.socket}P / {device.code}
      </text>
      {rows.map((row, ri) =>
        row.map((n, ci) => {
          const p = pinOf(n);
          const st = ROLE_STYLE[p?.role ?? "spare"];
          const cx = 24 + gap / 2 + ci * gap;
          const cy = ri === 0 ? 52 : 140;
          const on = hover === n;
          return (
            <g key={n} onMouseEnter={() => onHover(n)} onMouseLeave={() => onHover(null)} className="cursor-pointer">
              {on && <circle cx={cx} cy={cy} r={24} fill="none" stroke="#fff" strokeWidth={2} />}
              <circle cx={cx} cy={cy} r={18} fill={st.fill} stroke={st.stroke} strokeWidth={3} />
              <text x={cx} y={cy + 5} textAnchor="middle" fontSize="15" fontWeight={700} fill={st.text ?? "#111110"} className="num">
                {n}
              </text>
            </g>
          );
        }),
      )}
    </svg>
  );
}

export type SeqEl = { rung: string; kind: "no" | "nc" | "pb-no" | "pb-nc" | "timed-no" | "timed-nc" | "coil" | "lamp" | "buzzer"; x: number; y: number; label: string; on: boolean; color?: "red" | "green" | "yellow" };

export function SeqSymbol({ el }: { el: SeqEl }) {
  const { x, y, kind, on, label } = el;
  const ink = v("ink");
  const isContact = kind !== "coil" && kind !== "lamp" && kind !== "buzzer";
  if (isContact) {
    const nc = kind === "nc" || kind === "pb-nc" || kind === "timed-nc";
    const gap = on ? 3 : 7;
    return (
      <g>
        <rect x={x - 16} y={y - 15} width={32} height={30} fill="#fff" />
        <path d={`M${x - 16} ${y} H${x - gap} M${x + gap} ${y} H${x + 16}`} stroke={v("kec-control")} strokeWidth={3} />
        <path d={`M${x - gap} ${y - 11} V${y + 11} M${x + gap} ${y - 11} V${y + 11}`} stroke={ink} strokeWidth={2.4} />
        {on && <rect x={x - gap} y={y - 3} width={gap * 2} height={6} fill={v("ok")} />}
        {nc && <path d={`M${x - 11} ${y + 12} L${x + 11} ${y - 12}`} stroke={ink} strokeWidth={1.8} />}
        {(kind === "timed-no" || kind === "timed-nc") && <path d={`M${x - 9} ${y - 16} Q${x} ${y - 25} ${x + 9} ${y - 16}`} fill="none" stroke={ink} strokeWidth={1.6} />}
        {(kind === "pb-no" || kind === "pb-nc") && <path d={`M${x} ${y - 12} V${y - 24} M${x - 8} ${y - 24} H${x + 8}`} stroke={ink} strokeWidth={2} />}
        <text x={x} y={y + 26} textAnchor="middle" fontSize="10" fontWeight={600} fill={v("ink-2")} className="num">
          {label}
        </text>
      </g>
    );
  }
  if (kind === "coil")
    return (
      <g>
        {on && <circle cx={x} cy={y} r={24} fill={v("primary")} opacity={0.18} />}
        <circle cx={x} cy={y} r={17} fill={on ? v("primary") : "#fff"} stroke={on ? v("primary") : ink} strokeWidth={2.4} />
        <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight={700} fill={on ? "#fff" : ink} className="num">
          {label}
        </text>
      </g>
    );
  const lampFill = el.color === "red" ? "#ff4d4d" : el.color === "green" ? "#2ecc71" : "#ffd23f";
  if (kind === "lamp")
    return (
      <g>
        {on && <circle cx={x} cy={y} r={26} fill={lampFill} opacity={0.35} />}
        <circle cx={x} cy={y} r={15} fill={on ? lampFill : "#fff"} stroke={ink} strokeWidth={2.2} />
        <path d={`M${x - 10} ${y - 10} L${x + 10} ${y + 10} M${x + 10} ${y - 10} L${x - 10} ${y + 10}`} stroke={ink} strokeWidth={1.6} />
        <text x={x + 26} y={y + 4} fontSize="11" fontWeight={700} fill={ink} className="num">
          {label}
        </text>
      </g>
    );
  return (
    <g key={String(on)} className={on ? "v-nudge" : ""}>
      <path d={`M${x - 15} ${y + 9} A15 15 0 0 1 ${x + 15} ${y + 9} Z`} fill={on ? "#ffd23f" : "#fff"} stroke={ink} strokeWidth={2.2} />
      <text x={x + 26} y={y + 4} fontSize="11" fontWeight={700} fill={ink} className="num">
        {label}
      </text>
    </g>
  );
}

export function ExamSequence({ s, out, focus }: { s: SeqState; out: SeqOut; focus: string[] | null }) {
  const els: SeqEl[] = [
    { rung: "r1", kind: "no", x: 120, y: 80, label: "EOCR 10-5", on: s.trip },
    { rung: "r1", kind: "coil", x: 780, y: 80, label: "FR", on: out.fr },
    { rung: "r2", kind: "timed-nc", x: 300, y: 140, label: "FR 8-5", on: !(out.fr && s.flick) },
    { rung: "r2", kind: "lamp", x: 780, y: 140, label: "YL", on: out.yl, color: "yellow" },
    { rung: "r3", kind: "timed-no", x: 300, y: 200, label: "FR 8-6", on: out.fr && s.flick },
    { rung: "r3", kind: "buzzer", x: 780, y: 200, label: "BZ", on: out.bz },
    { rung: "r4", kind: "nc", x: 120, y: 280, label: "EOCR 10-4", on: !s.trip },
    { rung: "r4", kind: "no", x: 260, y: 280, label: "SS A", on: s.mode === "A" },
    { rung: "r4", kind: "no", x: 340, y: 280, label: "FLS 4-3", on: out.ctrl && s.mode === "A" && s.waterLow },
    { rung: "r4", kind: "coil", x: 780, y: 280, label: "X", on: out.x },
    { rung: "r5", kind: "no", x: 260, y: 360, label: "SS M", on: s.mode === "M" },
    { rung: "r5", kind: "pb-nc", x: 330, y: 360, label: "PB0", on: !s.pb0 },
    { rung: "r5", kind: "pb-no", x: 420, y: 360, label: "PB1", on: s.pb1 },
    { rung: "r5", kind: "no", x: 420, y: 410, label: "T 1-3", on: out.tcoil },
    { rung: "r5", kind: "nc", x: 520, y: 360, label: "X 1-4", on: !out.x },
    { rung: "r5", kind: "coil", x: 780, y: 360, label: "T", on: out.tcoil },
    { rung: "r6", kind: "no", x: 520, y: 470, label: "X 1-3", on: out.x },
    { rung: "r6", kind: "coil", x: 780, y: 470, label: "MC1", on: out.mc1 },
    { rung: "r7", kind: "timed-no", x: 710, y: 540, label: "T 8-6", on: out.tcoil && s.tDone },
    { rung: "r7", kind: "coil", x: 780, y: 540, label: "MC2", on: out.mc2 },
    { rung: "r8", kind: "no", x: 120, y: 600, label: "MC1 4-10", on: out.mc1 },
    { rung: "r8", kind: "lamp", x: 780, y: 600, label: "RL", on: out.rl, color: "red" },
    { rung: "r9", kind: "no", x: 120, y: 655, label: "MC2 4-10", on: out.mc2 },
    { rung: "r9", kind: "lamp", x: 780, y: 655, label: "GL", on: out.gl, color: "green" },
  ];
  const lines: { rung: string; d: string }[] = [
    { rung: "r1", d: "M50 80 H850" },
    { rung: "r2", d: "M200 80 V140 H850" },
    { rung: "r3", d: "M200 140 V200 H850" },
    { rung: "r4", d: "M50 280 H850" },
    { rung: "r5", d: "M200 280 V360 H850 M380 360 V410 H460 V360" },
    { rung: "r6", d: "M200 360 V470 H628 A12 12 0 0 1 652 470 H850 M600 360 V470" },
    { rung: "r7", d: "M640 360 V540 H850" },
    { rung: "r8", d: "M50 600 H850" },
    { rung: "r9", d: "M50 655 H850" },
  ];
  const live: Record<string, string | null> = {
    r1: out.fr ? "M50 80 H850" : null,
    r2: out.yl ? "M50 80 H200 V140 H850" : null,
    r3: out.bz ? "M50 80 H200 V200 H850" : null,
    r4: out.x ? "M50 280 H850" : null,
    r5: out.tcoil ? (s.pb1 ? "M50 280 H200 V360 H850" : "M50 280 H200 V360 H380 V410 H460 V360 H850") : null,
    r6: out.mc1 ? (out.mc1Auto ? "M50 280 H200 V470 H850" : "M50 280 H200 V360 H600 V470 H850") : null,
    r7: out.mc2 ? "M50 280 H200 V360 H640 V540 H850" : null,
    r8: out.rl ? "M50 600 H850" : null,
    r9: out.gl ? "M50 655 H850" : null,
  };
  const dim = (rung: string) => (focus && !focus.includes(rung) ? 0.18 : 1);
  const c = VOLTAIC_WIRE_ENGINE_V4.colors;
  return (
    <svg viewBox="0 0 900 690" className="h-auto w-full bg-white">
      {/* 전원 모선: L1(FUSE) 갈색 · L3(FUSE) 회색 */}
      <path d="M50 40 V670" stroke={s.mccb ? c.AC_L1 : v("line-strong")} strokeWidth={5} />
      <path d="M850 40 V670" stroke={s.mccb ? c.AC_L3 : v("line-strong")} strokeWidth={5} />
      <text x={50} y={28} textAnchor="middle" fontSize="11" fontWeight={700} fill={v("ink-2")} className="num">
        L1 / FUSE
      </text>
      <text x={850} y={28} textAnchor="middle" fontSize="11" fontWeight={700} fill={v("ink-2")} className="num">
        L3 / FUSE
      </text>
      {lines.map((l) => (
        <path key={l.rung + l.d} d={l.d} fill="none" stroke={c.CONTROL_YELLOW} strokeWidth={3} strokeLinejoin="round" opacity={dim(l.rung)} style={{ transition: "opacity 0.25s" }} />
      ))}
      {/* 이음점 */}
      {[[200, 80], [200, 140], [200, 280], [200, 360], [380, 360], [460, 360], [600, 360], [640, 360], [600, 470]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4.5} fill={v("ink")} />
      ))}
      {Object.entries(live).map(([rung, d]) =>
        d ? (
          <g key={rung} opacity={dim(rung)}>
            <path d={d} fill="none" stroke={v("flow")} strokeWidth={7} strokeOpacity={0.28} strokeLinejoin="round" />
            <Bolts d={d} dur={3.2} count={7} />
          </g>
        ) : null,
      )}
      {els.map((el) => (
        <g key={el.label} opacity={dim(el.rung)} style={{ transition: "opacity 0.25s" }}>
          <SeqSymbol el={el} />
        </g>
      ))}
      <path d="M260 294 V346" stroke={v("ink-3")} strokeWidth={1.5} strokeDasharray="3 3" />
    </svg>
  );
}

/* ── 동작 기록 바: 누른 것(입력)과 바뀐 것(출력)을 순서대로 ── */

export type TLKind = "in" | "on" | "off" | "warn" | "danger";
export type TLEvent = { id: number; t: number; kind: TLKind; text: string };

export function useTimeline(max = 60) {
  const [events, setEvents] = useState<TLEvent[]>([]);
  const t0 = useRef<number | null>(null);
  const seq = useRef(0);
  const push = useCallback(
    (kind: TLKind, text: string) => {
      const now = Date.now();
      if (t0.current === null) t0.current = now;
      const t = now - t0.current;
      setEvents((e) => [...e, { id: seq.current++, t, kind, text }].slice(-max));
    },
    [max],
  );
  const clear = useCallback(() => {
    t0.current = null;
    setEvents([]);
  }, []);
  return { events, push, clear };
}

const TL_DOT: Record<TLKind, string> = {
  in: "bg-primary",
  on: "bg-ok",
  off: "bg-line-strong",
  warn: "bg-warn",
  danger: "bg-danger",
};

export function Timeline({ events, onClear, empty = "아직 동작 기록이 없습니다. 전선을 연결하거나 스위치를 조작하면 순서가 여기에 기록됩니다." }: { events: TLEvent[]; onClear(): void; empty?: string }) {
  const track = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = track.current;
    if (el) el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
  }, [events.length]);
  return (
    <div className="flex items-stretch border-t border-line bg-surface">
      <div className="flex w-[112px] shrink-0 flex-col justify-center gap-0.5 border-r border-line px-3 py-2">
        <span className="text-caption font-bold text-ink">동작 기록</span>
        <span className="flex items-center gap-2 text-[11px] text-ink-3">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-[2px] bg-primary" />입력</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-ok" />출력</span>
        </span>
      </div>
      <ol ref={track} className="flex min-h-[52px] flex-1 items-center gap-0 overflow-x-auto px-3 py-2" aria-live="polite">
        {events.length === 0 && <li className="text-caption text-ink-3">{empty}</li>}
        {events.map((e, i) => (
          <li key={e.id} className="v-strip-in flex shrink-0 items-center">
            {i > 0 && <span className={`h-px w-4 ${e.kind === "in" ? "bg-line-strong" : "bg-ok/50"}`} />}
            <span className={`flex items-center gap-1.5 rounded-sm border px-2 py-1 text-caption ${e.kind === "in" ? "border-primary/40 bg-primary-soft text-primary" : e.kind === "danger" ? "border-danger/40 bg-danger-soft text-danger-ink" : e.kind === "warn" ? "border-warn/40 bg-warn-soft text-warn-ink" : "border-line bg-surface text-ink-2"}`}>
              <span className={`h-2 w-2 shrink-0 ${e.kind === "in" ? "rounded-[2px]" : "rounded-full"} ${TL_DOT[e.kind]}`} />
              <span className="font-semibold">{e.text}</span>
              <span className="num text-[11px] text-ink-3">{(e.t / 1000).toFixed(1)}s</span>
            </span>
          </li>
        ))}
      </ol>
      <button onClick={onClear} disabled={!events.length} className="shrink-0 border-l border-line px-3 text-caption font-semibold text-ink-3 hover:bg-primary-soft hover:text-primary disabled:opacity-40">
        지우기
      </button>
    </div>
  );
}

export function ExamParts({ timeline = false }: { timeline?: boolean } = {}) {
  const [devId, setDevId] = useState("EOCR");
  const [hover, setHover] = useState<number | null>(null);
  const [sheet, setSheet] = useState<"seq" | "wiring">("seq");
  const [zoom, setZoom] = useState(1);
  const [s, setS] = useState<SeqState>(SEQ_START);
  const [checks, setChecks] = useState<Set<string>>(new Set());
  const [elapsed, setElapsed] = useState(0);
  const [focus, setFocus] = useState<string[] | null>(null);
  const out = evaluate(s);
  const device = DEVICES.find((d) => d.id === devId)!;
  const wiring = validateExam(Q01);
  const usedRoles = [...new Set(device.pins.map((p) => p.role))];

  const tl = useTimeline();
  const prevOut = useRef(out);
  const apply = (patch: Partial<SeqState>, cue?: keyof typeof sfx) => {
    if (timeline) {
      const k = Object.keys(patch)[0] as keyof SeqState;
      const val = patch[k];
      const label: Partial<Record<keyof SeqState, string>> = {
        mccb: val ? "MCCB 올림" : "MCCB 내림",
        pb1: val ? "PB1 누름" : "PB1 뗌",
        pb0: val ? "PB0 누름" : "PB0 뗌",
        trip: val ? "EOCR 트립" : "EOCR 리셋",
        mode: val === "A" ? "셀렉터 자동" : "셀렉터 수동",
        waterLow: val ? "수위 낮음" : "수위 가득",
      };
      if (label[k] && s[k] !== val) tl.push(k === "trip" && val ? "danger" : "in", label[k]!);
    }
    const next = settle({ ...s, ...patch });
    const a = evaluate(s);
    const b = evaluate(next);
    if (cue) sfx[cue]();
    if (!a.mc1 && b.mc1) setTimeout(() => sfx.on(), 90);
    if (a.mc1 && !b.mc1) setTimeout(() => sfx.off(), 90);
    setChecks(observed(s, next, checks));
    setS(next);
  };

  // 타이머 T: 코일이 붙어 있는 동안 3초를 세고, 다 되면 8-6이 닫힘
  useEffect(() => {
    if (!out.tcoil || s.tDone) return;
    const start = Date.now();
    const id = setInterval(() => {
      const e = (Date.now() - start) / 1000;
      setElapsed(Math.min(3, e));
      if (e >= 3) {
        clearInterval(id);
        setS((p) => ({ ...p, tDone: true }));
        setChecks((c) => new Set(c).add("seq"));
        sfx.on();
      }
    }, 100);
    return () => clearInterval(id);
  }, [out.tcoil, s.tDone]);

  // 동작 기록: 출력이 바뀌면 순서대로 남김 (YL·BZ 깜빡임은 FR 하나로 묶음)
  useEffect(() => {
    if (!timeline) return;
    const a = prevOut.current;
    const watch: [keyof SeqOut, string][] = [["ctrl", "제어 전원"], ["x", "X"], ["tcoil", "T"], ["mc1", "MC1"], ["mc2", "MC2"], ["fr", "FR 경보"]];
    for (const [k, name] of watch) if (a[k] !== out[k]) tl.push(out[k] ? (k === "fr" ? "danger" : "on") : "off", `${name} ${out[k] ? "켜짐" : "꺼짐"}`);
    prevOut.current = out;
  });

  // 플리커: 트립 중이면 0.6초마다 8-5 / 8-6이 번갈아
  useEffect(() => {
    if (!out.tripBus) return;
    const id = setInterval(() => setS((p) => ({ ...p, flick: !p.flick })), 600);
    return () => clearInterval(id);
  }, [out.tripBus]);

  const pressBtn = (code: "PB1" | "PB0", label: string, color: "green" | "red") => {
    const key = code === "PB1" ? "pb1" : "pb0";
    const down = s[key];
    const face = color === "green" ? "#1f9d55" : "#d93636";
    return (
      <button
        aria-label={label ? `${code} ${label}` : code}
        onPointerDown={() => apply({ [key]: true } as Partial<SeqState>, "press")}
        onPointerUp={() => apply({ [key]: false } as Partial<SeqState>)}
        onPointerLeave={() => down && apply({ [key]: false } as Partial<SeqState>)}
        className="group flex select-none flex-col items-center gap-1"
      >
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-[#c9d1dc] bg-[#e9edf2] shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)]">
          <span
            className={`h-8 w-8 rounded-full transition-transform duration-75 ${down ? "translate-y-0.5 scale-90" : "group-hover:brightness-110"}`}
            style={{ background: face, boxShadow: down ? "inset 0 2px 3px rgb(0 0 0 / 0.35)" : "inset 0 -3px 0 rgb(0 0 0 / 0.25)" }}
          />
        </span>
        <span className="num text-[11px] font-bold leading-none text-ink">{code}</span>
        <span className="text-[11px] leading-none text-ink-3">{label}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        {/* 도면 위에서 돌려 보기 */}
        <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <span className="text-body font-bold">
              동작 회로도 <span className="font-normal text-ink-3">공개문제 01번 제어회로</span>
            </span>
            <span className={`rounded-sm px-2 py-0.5 text-caption font-bold ${out.mc1 ? "bg-ok-soft text-ok-ink" : s.mccb ? "bg-primary-soft text-primary" : "bg-surface-sunken text-ink-3"}`}>
              {out.tripBus ? "트립" : out.mc2 ? "MC1 / MC2 운전" : out.mc1 ? "MC1 운전" : s.mccb ? "대기" : "전원 꺼짐"}
            </span>
          </div>
          <StatusStrip
            tone={out.tripBus ? "danger" : out.mc1 ? "ok" : "info"}
            title={out.tripBus ? "과전류 트립. 제어 전원이 끊겼습니다." : out.mc2 ? "M1, M2가 차례로 돌고 있습니다." : out.mc1 ? "MC1이 붙었습니다. 노란 번개가 지나는 줄이 지금 전기가 흐르는 줄입니다." : s.mccb ? "제어 전원이 들어왔습니다." : "MCCB가 내려가 있습니다."}
            hint={out.tripBus ? "EOCR 10-4가 열리고 10-5가 닫혀 YL, BZ가 번갈아 켜집니다. 리셋을 누르십시오." : out.mc1 ? "" : s.mccb ? (s.mode === "M" ? "PB1을 눌러 기동해 보십시오." : "자동입니다. 물이 낮으면 X가 붙습니다.") : "오른쪽에서 MCCB를 올려 보십시오."}
            pulse={out.tripBus ? 1 : 0}
          />
          <ExamSequence s={s} out={out} focus={focus} />
          {timeline && <Timeline events={tl.events} onClear={tl.clear} empty="MCCB를 올리고 PB1을 눌러 보십시오. 누른 것과 붙은 것이 순서대로 쌓입니다." />}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-caption text-ink-3">
            <span>
              제어선 <span className="font-semibold" style={{ color: VOLTAIC_WIRE_ENGINE_V4.colors.CONTROL_YELLOW }}>황색</span> / 모선 L1 갈색 / L3 회색 / 붙은 접점은 초록 막대
            </span>
            <span className="flex items-center gap-1.5">
              <ToneIcon tone={wiring.isValid ? "ok" : "danger"} size={14} /> 결선 규칙 <span className="num font-semibold text-ink">{wiring.score}</span>
            </span>
          </div>
        </div>

        {/* 시험판 + 동작 확인 */}
        <div className="flex flex-col gap-4">
          <div className="rounded-md border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="text-body font-bold">가상 시험판</span>
              <button onClick={() => (setS(SEQ_START), setChecks(new Set()), setElapsed(0), tl.clear(), sfx.click())} className={`${btn.ghost} h-8 text-caption`}>
                처음 상태로
              </button>
            </div>
            <div className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-semibold text-ink-3">MCCB 주전원</span>
                  <button onClick={() => apply({ mccb: !s.mccb }, s.mccb ? "off" : "on")} className="v-press flex h-8 items-center gap-2" aria-pressed={s.mccb}>
                    <span className={`relative h-[18px] w-10 rounded-full ${s.mccb ? "bg-primary" : "bg-line-strong"} v-knob`}>
                      <span className="absolute left-[2.5px] top-[2.5px] h-[13px] w-[13px] rounded-full bg-white v-knob" style={{ transform: `translateX(${s.mccb ? 22 : 0}px)` }} />
                    </span>
                    <span className="text-body font-semibold">{s.mccb ? "올림" : "내림"}</span>
                  </button>
                </div>
                <Seg label="셀렉터 SS" value={s.mode} options={["M", "A"] as const} onChange={(m) => apply({ mode: m, hold: false }, "click")} render={(m) => (m === "M" ? "수동 M" : "자동 A")} />
                <Seg label="수위 FLS" value={s.waterLow ? "low" : "high"} options={["low", "high"] as const} onChange={(w) => apply({ waterLow: w === "low" }, "click")} render={(w) => (w === "low" ? "낮음" : "가득")} />
              </div>
              <div className="flex flex-wrap items-end justify-between gap-3 rounded-md border border-line bg-surface-sunken px-3 py-3">
                <div className="flex items-end gap-3">
                  {pressBtn("PB0", "정지", "red")}
                  {pressBtn("PB1", "기동", "green")}
                </div>
                <span className="h-12 w-px bg-line-strong" />
                <div className="flex items-end gap-2.5">
                  <PilotLamp code="RL" label="운전" color="red" on={out.rl} />
                  <PilotLamp code="GL" label="운전2" color="green" on={out.gl} />
                  <PilotLamp code="YL" label="경보" color="yellow" on={out.yl} />
                  <div className="flex flex-col items-center gap-1">
                    <span key={String(out.bz)} className={`flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#c9d1dc] ${out.bz ? "bg-[#ffd23f] v-nudge" : "bg-[#2b3a55]"}`}>
                      <PartIcon id="buzzer" size={28} />
                    </span>
                    <span className="num text-[11px] font-bold leading-none text-ink">BZ</span>
                    <span className="text-[11px] leading-none text-ink-3">부저</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => apply({ trip: true }, "danger")} disabled={!s.mccb || s.trip} className={`${!s.mccb || s.trip ? btn.disabled : btn.danger} v-press h-9 flex-1`}>
                  EOCR 트립
                </button>
                <button onClick={() => apply({ trip: false }, "click")} disabled={!s.trip} className={`${s.trip ? btn.secondary : btn.disabled} v-press h-9 flex-1`}>
                  리셋
                </button>
                <span className="num rounded-sm bg-surface-sunken px-2.5 py-1.5 text-caption text-ink-2">
                  T <b className="text-ink">{(out.tcoil ? (s.tDone ? 3 : elapsed) : 0).toFixed(1)}</b> / 3.0초
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col rounded-md border border-line bg-surface">
            <div className="flex items-baseline justify-between border-b border-line px-4 py-2.5">
              <span className="text-body font-bold">동작 확인</span>
              <span className="num text-caption text-ink-3">
                <b className="text-body text-ink">{checks.size}</b> / {CHECKS.length}
              </span>
            </div>
            <ul className="flex flex-col py-1">
              {CHECKS.map((ck) => {
                const done = checks.has(ck.id);
                return (
                  <li key={ck.id} onMouseEnter={() => setFocus(ck.rungs)} onMouseLeave={() => setFocus(null)} className="flex cursor-default items-start gap-2.5 px-4 py-1.5 hover:bg-primary-soft">
                    {done ? <ToneIcon tone="ok" size={18} /> : <span className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded-full border-2 border-line-strong" />}
                    <span className="min-w-0 text-caption">
                      <span className={`block text-body ${done ? "text-ink" : "text-ink-2"}`}>{ck.title}</span>
                      {!done && <span className="text-ink-3">{ck.how}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-auto border-t border-line px-4 py-2 text-caption text-ink-3">항목에 마우스를 올리면 그 동작에 쓰이는 줄만 회로도에 남습니다.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        {/* 소켓 핀 번호 */}
        <div className="flex flex-col rounded-md border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <span className="text-body font-bold">소켓 핀 번호</span>
            <span className="num text-caption text-ink-3">Q-Net 9p 기준</span>
          </div>
          <div className="flex flex-wrap gap-1.5 border-b border-line px-3 py-2.5">
            {DEVICES.map((d) => (
              <button
                key={d.id}
                onClick={() => (sfx.click(), setDevId(d.id))}
                className={`v-press h-8 rounded-sm border px-2.5 text-caption font-semibold ${d.id === devId ? "border-primary bg-primary text-white" : "border-line-strong bg-surface text-ink-2 hover:border-primary-hover"}`}
              >
                <span className="num">{d.code}</span> <span className={d.id === devId ? "text-white/80" : "text-ink-3"}>{d.name}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col items-center gap-3 p-4">
            <SocketPins device={device} hover={hover} onHover={setHover} />
            <div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
              {usedRoles.map((r) => (
                <span key={r} className="flex items-center gap-1.5 text-caption text-ink-2">
                  <span className="h-3 w-3 rounded-full border-2" style={{ background: ROLE_STYLE[r].fill, borderColor: ROLE_STYLE[r].stroke }} />
                  {ROLE_STYLE[r].name}
                </span>
              ))}
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-px border-t border-line bg-line">
            {[...device.pins]
              .sort((a, b) => a.n - b.n)
              .map((p) => (
                <li key={p.n} onMouseEnter={() => setHover(p.n)} onMouseLeave={() => setHover(null)} className={`flex items-center gap-2 px-3 py-1.5 text-caption ${hover === p.n ? "bg-primary-soft" : "bg-surface"}`}>
                  <span className="num w-6 text-right font-bold text-ink">{p.n}</span>
                  <span className="text-ink-2">{p.label}</span>
                </li>
              ))}
          </ul>
          <p className="border-t border-line px-4 py-2.5 text-caption text-ink-2">{device.rule}</p>
        </div>

        {/* 원본 도면 */}
        <div className="overflow-hidden rounded-md border border-line-strong bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2">
            <Seg label="" value={sheet} options={["seq", "wiring"] as const} onChange={(x) => (sfx.click(), setSheet(x), setZoom(1))} render={(x) => (x === "seq" ? "원본 회로도 7p" : "기구 내부 결선도 9p")} />
            <div className="flex items-center gap-1">
              {[1, 1.5, 2].map((z) => (
                <button key={z} onClick={() => setZoom(z)} className={`num v-press h-8 w-12 rounded-sm border text-caption font-semibold ${zoom === z ? "border-primary bg-primary text-white" : "border-line-strong text-ink-2"}`}>
                  {Math.round(z * 100)}%
                </button>
              ))}
            </div>
          </div>
          <div className="h-[460px] overflow-auto bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(sheet === "seq" ? "/exam/sequence_01.png" : "/exam/internal_wiring.png")} alt={sheet === "seq" ? "공개문제 01번 시퀀스 회로도" : "기구 내부 결선도"} style={{ width: `${zoom * 100}%`, maxWidth: "none" }} className="block" />
          </div>
          <div className="flex items-center justify-between border-t border-line px-4 py-2 text-caption text-ink-3">
            <span>한국산업인력공단 2025-2026 전기기능사 실기 공개문제 01번</span>
            <span className="num">3상 3선식 AC 220V 60Hz</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SheetFrame({ w, h, cols, rows, no, name }: { w: number; h: number; cols: number; rows: number; no: string; name: string }) {
  const m = 8;
  const band = 12;
  const ix = m + band;
  const iw = w - ix * 2;
  const ih = h - ix * 2;
  const tb = { w: 150, h: 36 };
  const tx = w - ix - tb.w;
  const ty = h - ix - tb.h;
  const line = v("line-strong");
  const ink3 = v("ink-3");
  return (
    <g fontFamily="var(--font-jetbrains), monospace">
      <rect x={m} y={m} width={w - m * 2} height={h - m * 2} fill="none" stroke={line} />
      <rect x={ix} y={ix} width={iw} height={ih} fill="none" stroke={v("ink-3")} strokeWidth={1.2} />
      {Array.from({ length: cols }, (_, i) => {
        const x0 = ix + (iw / cols) * i;
        const cx = x0 + iw / cols / 2;
        return (
          <g key={`c${i}`}>
            {i > 0 && <path d={`M${x0} ${m} V${ix} M${x0} ${h - ix} V${h - m}`} stroke={line} />}
            <text x={cx} y={m + 9} textAnchor="middle" fontSize="8" fill={ink3}>{i + 1}</text>
            <text x={cx} y={h - m - 3} textAnchor="middle" fontSize="8" fill={ink3}>{i + 1}</text>
          </g>
        );
      })}
      {Array.from({ length: rows }, (_, i) => {
        const y0 = ix + (ih / rows) * i;
        const cy = y0 + ih / rows / 2 + 3;
        const letter = String.fromCharCode(65 + i);
        return (
          <g key={`r${i}`}>
            {i > 0 && <path d={`M${m} ${y0} H${ix} M${w - ix} ${y0} H${w - m}`} stroke={line} />}
            <text x={m + 6} y={cy} textAnchor="middle" fontSize="8" fill={ink3}>{letter}</text>
            <text x={w - m - 6} y={cy} textAnchor="middle" fontSize="8" fill={ink3}>{letter}</text>
          </g>
        );
      })}
      <g transform={`translate(${tx} ${ty})`}>
        <rect width={tb.w} height={tb.h} fill={v("surface")} stroke={v("ink-3")} strokeWidth={1.2} />
        <path d={`M0 ${tb.h / 2} H${tb.w} M64 ${tb.h / 2} V${tb.h} M112 ${tb.h / 2} V${tb.h}`} stroke={line} />
        <text x={6} y={12} fontSize="8.5" fontWeight={700} fill={v("ink")} fontFamily="var(--font-pretendard), sans-serif">
          Volume. 1 회로 작업판
        </text>
        <text x={6} y={30} fontSize="8" fill={v("ink-2")}>{no}</text>
        <text x={70} y={30} fontSize="8" fill={v("ink-2")} fontFamily="var(--font-pretendard), sans-serif">{name}</text>
        <text x={118} y={30} fontSize="8" fill={v("ink-2")}>NTS</text>
      </g>
    </g>
  );
}


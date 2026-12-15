"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flowSpeed, ohmLabel, type Ohms } from "../../design/circuit";
import { CAP_C, FDEF, GRID, LEAD, cdsOhms, cleanLayout, runFree, termKey, termPos, termsOf, unconnected, wirePaths, wirePoints, type FCircuit, type FIssue, type FPart, type FResult, type FType, type Term } from "../../design/freeCircuit";
import type { Mission } from "./missions";
import { sfx } from "../../design/sound";
import { CIRCUIT_KEY, progress } from "../progress";
import { VOLTAIC_WIRE_ENGINE_V4, wireLayersForPath } from "../../design/wire";
import { HeatWaves } from "../../design/sections";
import { WireGuide } from "./WireGuide";
import { Bolts, DiagCard, PanelButton, PartIcon, PartImg, LedIndicator, Readout, SOUND_OF, Seg, SheetFrame, StatusStrip, Timeline, btn, imgOf, useTimeline, v } from "../../design/kit";

/**
 * 회로 만들기: 자유 회로도 편집기 + 실행.
 * 화면 순서는 디자인 시스템 가이드(08 회로 작업판)와 같다: 제어반 → 상태 띠 → 도면 → 동작 기록 → 측정값.
 */

const W = 960;
const H = 540;

const PREFIX: Record<FType, string> = { battery: "BT", switch: "SW", resistor: "R", led: "LED", lamp: "LP", push: "PB", buzzer: "BZ", motor: "M", fuse: "F", diode: "D", ammeter: "AM", cds: "CDS", capacitor: "C", relay: "K", servo: "SV" };

/** 부품 목록: 종류별로 접었다 펴는 드롭다운 */
type Entry = { key: string; type: FType; name: string; img: string; extra?: Partial<FPart> };
// 스위치와 표시등은 3D 부품 그대로 실무 명칭을 쓴다 (슬라이드, 토글, 택트, 푸시버튼 스위치, 표시등)
const CATALOG: { cat: string; items: Entry[] }[] = [
  {
    cat: "전원",
    items: [
      { key: "bt15", type: "battery", name: "건전지 1.5V", img: "battery_1_5v", extra: { volts: 1.5 } },
      { key: "bt3", type: "battery", name: "건전지 3V", img: "battery_3v", extra: { volts: 3 } },
      { key: "bt6", type: "battery", name: "건전지 6V", img: "battery_6v", extra: { volts: 6 } },
      { key: "bt9", type: "battery", name: "건전지 9V", img: "battery_9v", extra: { volts: 9 } },
    ],
  },
  {
    cat: "스위치",
    items: [
      { key: "sw", type: "switch", name: "슬라이드 스위치", img: "slideSwitch" },
      { key: "tg", type: "switch", name: "토글 스위치", img: "toggleSwitch", extra: { look: "toggleSwitch" } },
      { key: "pb", type: "push", name: "택트 스위치", img: "pushButton_tactile" },
      { key: "pb22", type: "push", name: "푸시버튼 스위치", img: "pushButton_22mm", extra: { look: "pushButton_22mm" } },
    ],
  },
  {
    cat: "저항과 보호",
    items: [
      { key: "r", type: "resistor", name: "저항", img: "resistor" },
      { key: "vr", type: "resistor", name: "가변저항", img: "potentiometer", extra: { look: "potentiometer", ohms: 1000 } },
      { key: "f", type: "fuse", name: "퓨즈 1A", img: "fuse" },
      { key: "d", type: "diode", name: "다이오드", img: "diode" },
      { key: "c", type: "capacitor", name: "콘덴서", img: "capacitor", extra: { vc: 0 } },
    ],
  },
  {
    cat: "빛",
    items: [
      { key: "led", type: "led", name: "LED", img: "led" },
      { key: "lp", type: "lamp", name: "꼬마전구 3V", img: "lamp" },
      { key: "pl", type: "lamp", name: "표시등", img: "pilotLamp", extra: { look: "pilotLamp" } },
    ],
  },
  { cat: "센서", items: [{ key: "cds", type: "cds", name: "빛 센서(CDS)", img: "cds", extra: { light: 1 } }] },
  { cat: "소리", items: [{ key: "bz", type: "buzzer", name: "부저", img: "buzzer" }] },
  {
    cat: "움직임",
    items: [
      { key: "m", type: "motor", name: "DC 모터", img: "dcMotor" },
      { key: "sv", type: "servo", name: "서보 모터", img: "servo" },
      { key: "k", type: "relay", name: "릴레이", img: "relay" },
    ],
  },
  { cat: "측정", items: [{ key: "am", type: "ammeter", name: "전류계", img: "ammeter" }] },
];
/** 숫자 키 1~8 */
const HOTKEYS = ["bt9", "sw", "r", "led", "lp", "pb", "bz", "m"];
const ENTRY = Object.fromEntries(CATALOG.flatMap((c) => c.items).map((e) => [e.key, e]));
/** 부품 그림 크기: 작은 부품(저항)도 잘 보이게 키운다 */
const IMG_SIZE: Record<FType, number> = { battery: 80, switch: 70, resistor: 92, led: 74, lamp: 74, push: 66, buzzer: 66, motor: 76, fuse: 80, diode: 80, ammeter: 78, cds: 70, capacitor: 72, relay: 76, servo: 80 };
const GLOWS = new Set<FType>(["led", "lamp"]);
const LOOK_NAME: Record<string, string> = { toggleSwitch: "토글 스위치", potentiometer: "가변저항", pushButton_22mm: "푸시버튼 스위치", pilotLamp: "표시등" };
const TYPE_NAME: Partial<Record<FType, string>> = { switch: "슬라이드 스위치", push: "택트 스위치", cds: "빛 센서(CDS)" };
const nameOf = (p: FPart) => (p.look && LOOK_NAME[p.look]) || (p.type === "battery" ? `건전지 ${p.volts ?? 9}V` : (TYPE_NAME[p.type] ?? FDEF[p.type].name));
/** 가변저항 눈금: 100Ω ~ 10kΩ (로그) */
const potToOhms = (k: number) => Math.round(100 * 100 ** k);
const ohmsToPot = (o: number) => Math.log(Math.max(100, o) / 100) / Math.log(100);
const fmtOhm = (o: number) => (o >= 1000 ? `${(o / 1000).toFixed(o >= 10000 ? 0 : 1)}kΩ` : `${Math.round(o)}Ω`);
/** 저항값 고르기: 예제 회로에 쓰는 330Ω도 함께 */
const RES_OPTIONS = [22, 100, 220, 330, 470, 1000] as const;

const STORE_KEY = CIRCUIT_KEY;

/** 예제를 도면 가운데로 옮긴다 (격자 40px에 맞춤) */
function centered(c: FCircuit): FCircuit {
  if (!c.parts.length) return c;
  const xs = c.parts.map((p) => p.x);
  const ys = c.parts.map((p) => p.y);
  const dx = Math.round((W / 2 - (Math.min(...xs) + Math.max(...xs)) / 2) / 40) * 40;
  const dy = Math.round((H / 2 - 20 - (Math.min(...ys) + Math.max(...ys)) / 2) / 40) * 40;
  return { ...c, parts: c.parts.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) };
}

type Drag =
  | { kind: "part"; id: string; dx: number; dy: number; moved: boolean; orig: FCircuit }
  | { kind: "wire"; from: { p: string; t: Term }; trail: { x: number; y: number }[]; snap: { p: string; t: Term; ok: boolean } | null }
  | null;

type Snap = { circuit: FCircuit; batteryV: number; batteryI: number; bright: number };

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

const SHORTCUTS: [string, string][] = [
  ["⌘/Ctrl Z", "되돌리기"],
  ["⌘/Ctrl ⇧ Z 또는 Ctrl Y", "다시 하기"],
  ["Delete 또는 Backspace", "고른 것 지우기"],
  ["⌘/Ctrl C, X, V", "복사, 잘라내기, 붙여넣기"],
  ["⌘/Ctrl D", "복제"],
  ["R", "90° 돌리기"],
  ["← ↑ → ↓", "옮기기 (⇧ 함께: 크게)"],
  ["Space", "실행 / 정지 (PB1, PB2)"],
  ["1 ~ 8", "자주 쓰는 부품 놓기"],
  ["M", "전압계 켜고 끄기"],
  ["⇧ Alt F", "깔끔하게 정리"],
  ["⌘/Ctrl S", "이 브라우저에 저장"],
  ["Esc", "선택 해제, 잇기 취소"],
  ["?", "단축키 보기"],
];

type Props = {
  /** 처음 회로 (안전 실습에서 고른 사물의 회로) */
  preset?: { id: string; name: string; circuit: FCircuit };
  /** 이 브라우저에 저장하고 불러올지 */
  persist?: boolean;
  /** 진단이 바뀔 때마다 알려 준다 (안전 실습의 위험도 화살표) */
  onIssues?: (issues: FIssue[], power: boolean) => void;
  /** 계산 결과가 바뀔 때마다 (사물 3D가 같이 움직이게) */
  onState?: (result: FResult, power: boolean, circuit: FCircuit) => void;
  /** 작업판만 보인다: 왼쪽 부품 목록과 아래 기록, 측정값, 전 vs 후를 뺀다 (4단계 전선 배선하기) */
  lean?: boolean;
  /** 회로가 정상 동작할 때 "다음 단계로 이동"이 할 일. 없으면 3단계 도면 기호 읽기로 간다 */
  onNext?: () => void;
  /** 02 예제 회로: 부품이 놓인 채로 시작하고, 작업판 위 연결 가이드가 미션 순서대로 안내한다 */
  mission?: Mission;
};

export default function Simulator({ preset, persist = true, onIssues, onState, lean = false, onNext, mission }: Props = {}) {
  // 처음에는 부품만 놓고 전선은 비워 둔다. 연결 가이드가 목표 회로의 전선을 하나씩 안내한다
  // 예제는 연결 가이드 자리를 비워 둔 배치 그대로 쓴다 (가운데로 옮기지 않는다)
  const guideTarget = useMemo(() => (mission ? mission.circuit : preset ? centered(preset.circuit) : null), [preset, mission]);
  const startCircuit: FCircuit = guideTarget ? { ...guideTarget, wires: [] } : { parts: [], wires: [] };
  const [lab, setLab] = useState(() => ({ ...runFree(startCircuit, false), power: false, pulse: 0 }));
  const [pending, setPending] = useState<{ p: string; t: Term } | null>(null); // 단자 하나를 누른 뒤 다음 단자를 기다리는 중
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null);
  const [meter, setMeter] = useState(false);
  const [probe, setProbe] = useState<{ red: string | null; black: string | null }>({ red: null, black: null });
  const [past, setPast] = useState<FCircuit[]>([]);
  const [future, setFuture] = useState<FCircuit[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag>(null);
  const [focus, setFocus] = useState(false);
  const [popClosed, setPopClosed] = useState<string | null>(null); // 닫은 팝업 종류 (종류가 바뀌면 다시 뜬다)
  const [before, setBefore] = useState<Snap | null>(null);
  const [ghost, setGhost] = useState(false);
  const [help, setHelp] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const touched = useRef(false); // 예제를 그대로 켠 것과 직접 고친 것을 나눈다
  const [query, setQuery] = useState("");
  const clip = useRef<FPart | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const seq = useRef(100);
  const tl = useTimeline();
  const c = lab.circuit;
  const r = lab.result;

  const say = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(id);
  }, [toast]);

  const snapOf = (l: typeof lab): Snap => ({
    circuit: l.circuit,
    batteryV: l.result.ran ? l.result.batteryV : 0,
    batteryI: Math.abs(l.result.batteryI),
    bright: Math.max(0, ...Object.values(l.result.brightness)),
  });

  /** 다시 계산. 부품을 바꾸면 전원은 먼저 꺼진다 (가이드 14 실행 규칙). */
  const commit = (next0: FCircuit, power: boolean, cue?: keyof typeof sfx) => {
    // 전원을 끄면 콘덴서는 방전된 것으로 본다
    const next = power || !next0.parts.some((p) => p.type === "capacitor" && p.vc) ? next0 : { ...next0, parts: next0.parts.map((p) => (p.type === "capacitor" ? { ...p, vc: 0 } : p)) };
    const res = runFree(next, power);
    const prevTop = lab.issues[0];
    const top = res.issues[0];
    if (cue) sfx[cue]();
    const changed = prevTop.code !== top.code;
    if (changed) setTimeout(() => sfx[SOUND_OF[top.level]](), cue ? 110 : 0);
    setLab({ ...res, power, pulse: changed && (top.level === "danger" || top.level === "warn") ? lab.pulse + 1 : lab.pulse });
  };

  /** 회로를 바꾸는 모든 동작: 되돌리기 기록 + 전원 끄기 + 비교용 '아까' 저장 */
  const edit = (next: FCircuit, note?: string, from: FCircuit = c) => {
    touched.current = true;
    setPast((p) => [...p, from].slice(-80));
    setFuture([]);
    if (lab.power && lab.result.ran) setBefore(snapOf(lab));
    if (note) tl.push("in", note);
    commit(next, false, lab.power ? "off" : "click");
  };

  const undo = () => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setPast(past.slice(0, -1));
    setFuture((f) => [c, ...f]);
    if (sel && !prev.parts.some((p) => p.id === sel) && !prev.wires.some((w) => w.id === sel)) setSel(null);
    tl.push("in", "되돌리기");
    commit(prev, false, lab.power ? "off" : "click");
    say("되돌렸습니다");
  };
  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setFuture(future.slice(1));
    setPast((p) => [...p, c]);
    tl.push("in", "다시 하기");
    commit(next, false, lab.power ? "off" : "click");
    say("다시 했습니다");
  };

  const run = (on: boolean) => {
    if (on === lab.power) return sfx.press();
    tl.push("in", on ? "PB1 실행" : "PB2 정지");
    commit(c, on, on ? "on" : "off");
  };

  const nextId = (type: FType) => {
    let n = 1;
    while (c.parts.some((p) => p.id === `${PREFIX[type]}${n}`)) n++;
    return `${PREFIX[type]}${n}`;
  };
  const freeSpot = (pref?: { x: number; y: number }) => {
    const spots = [pref, { x: 440, y: 300 }, { x: 600, y: 300 }, { x: 280, y: 320 }, { x: 440, y: 180 }, { x: 760, y: 360 }, { x: 600, y: 420 }, { x: 280, y: 440 }].filter(Boolean) as { x: number; y: number }[];
    return spots.find((s) => !c.parts.some((p) => Math.abs(p.x - s.x) < 70 && Math.abs(p.y - s.y) < 70)) ?? { x: 440 + (seq.current % 5) * 40, y: 300 };
  };
  const addPart = (type: FType, extra: Partial<FPart> = {}) => {
    const id = nextId(type);
    const at = freeSpot();
    edit({ ...c, parts: [...c.parts, { id, type, x: at.x, y: at.y, rot: 0, ohms: type === "resistor" ? 470 : undefined, on: type === "switch" ? true : type === "push" ? false : undefined, ...extra }] }, `${id} 놓기`);
    setSel(id);
  };
  const addEntry = (e: Entry) => addPart(e.type, e.extra);
  const removeSel = (verb = "지우기") => {
    if (!sel) return;
    edit({ parts: c.parts.filter((p) => p.id !== sel), wires: c.wires.filter((w) => w.id !== sel && w.a.p !== sel && w.b.p !== sel) }, `${sel} ${verb}`);
    setSel(null);
  };
  const patchSel = (patch: Partial<FPart>, note: string) => sel && edit({ ...c, parts: c.parts.map((p) => (p.id === sel ? { ...p, ...patch } : p)) }, note);
  /** 실행 중에도 바로 바뀌는 조절 (빛 센서 밝기, 가변저항 돌리기): 전원을 끄지 않는다 */
  const livePatch = (id: string, patch: Partial<FPart>) => commit({ ...c, parts: c.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)) }, lab.power);
  /** 예제 실험 조절: 전압, 저항값 바꾸기 (회로가 바뀌므로 전원은 꺼진다) */
  const patchParts = (ids: string[], patch: Partial<FPart>, note: string) => edit({ ...c, parts: c.parts.map((p) => (ids.includes(p.id) ? { ...p, ...patch } : p)) }, note);
  const selPart = c.parts.find((p) => p.id === sel);
  const rotate = () => selPart && patchSel({ rot: (selPart.rot + 90) % 360 }, `${selPart.id} 돌리기`);
  const setOhms = (ohms: Ohms) => selPart && patchSel({ ohms: ohms || 22 }, `${selPart.id} ${ohmLabel(selPart.ohms as Ohms)}→${ohmLabel(ohms)}`);
  const renew = () => selPart && patchSel({ burned: false }, `${selPart.id} 새 부품`);
  const toggleSwitch = (id: string) => {
    const p = c.parts.find((x) => x.id === id)!;
    tl.push("in", `${id} ${p.on ? "끔" : "켬"}`);
    commit({ ...c, parts: c.parts.map((x) => (x.id === id ? { ...x, on: !x.on } : x)) }, lab.power, "click");
  };
  const tidy = () => {
    sfx.click();
    setPast((p) => [...p, c]);
    setFuture([]);
    tl.push("in", "깔끔하게 정리");
    commit(cleanLayout(c), lab.power);
  };
  const resetAll = () => {
    setSel(null);
    setBefore(null);
    tl.clear();
    edit({ parts: [], wires: [] }, "모두 비우기");
    say("빈 도면입니다. 왼쪽에서 부품을 골라 보십시오");
  };
  const copy = () => {
    if (!selPart) return false;
    clip.current = selPart;
    say(`${selPart.id} 복사했습니다`);
    return true;
  };
  const paste = () => {
    const src = clip.current;
    if (!src) return;
    const id = nextId(src.type);
    const at = freeSpot({ x: src.x + 80, y: src.y + 40 });
    edit({ ...c, parts: [...c.parts, { ...src, id, x: at.x, y: at.y, burned: false }] }, `${id} 붙여넣기`);
    setSel(id);
  };
  const nudge = (dx: number, dy: number) => selPart && patchSel({ x: Math.max(60, Math.min(W - 60, selPart.x + dx)), y: Math.max(60, Math.min(H - 60, selPart.y + dy)) }, "");
  const save = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(c));
      say("이 브라우저에 저장했습니다");
    } catch {
      say("저장할 수 없는 환경입니다");
    }
  };

  // 고칠 때마다 이 브라우저에 저장해 둔다 (부품 장바구니가 이 회로를 읽는다)
  useEffect(() => {
    if (!persist) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify({ ...c, parts: c.parts.map((p) => ({ ...p, burned: false })) }));
      } catch {
        /* 저장이 막혀 있으면 넘어간다 */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [c, persist]);

  // 저장해 둔 회로가 있으면 불러오기
  useEffect(() => {
    if (!persist) return;
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as FCircuit;
      if (!Array.isArray(saved.parts)) return;
      setLab((l) => ({ ...l, ...runFree(saved, false), power: false }));
      touched.current = true;
      setToast({ id: Date.now(), text: "저장해 둔 회로를 불러왔습니다" });
    } catch {
      /* 저장소를 못 쓰면 예제로 시작 */
    }
  }, [persist]);

  // 고른 사물이 바뀌면 그 회로로 새로 시작
  const presetId = preset?.id;
  useEffect(() => {
    if (!preset) return;
    setLab({ ...runFree({ ...centered(preset.circuit), wires: [] }, false), power: false, pulse: 0 });
    setPast([]);
    setFuture([]);
    setSel(null);
    setBefore(null);
    tl.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetId]);

  // 콘덴서 충전: 실행 중이면 흐른 전류만큼 콘덴서 전압이 올라가고, 다 차면 전류가 멈춘다
  const charging = lab.power && c.parts.some((p) => p.type === "capacitor" && Math.abs(r.partI[p.id] ?? 0) > 2e-5);
  useEffect(() => {
    if (!charging) return;
    const id = setInterval(() => {
      setLab((l) => {
        if (!l.power) return l;
        const parts = l.circuit.parts.map((p) => (p.type === "capacitor" ? { ...p, vc: (p.vc ?? 0) + ((l.result.partI[p.id] ?? 0) * 0.08) / CAP_C } : p));
        return { ...l, ...runFree({ ...l.circuit, parts }, true) };
      });
    }, 80);
    return () => clearInterval(id);
  }, [charging]);

  useEffect(() => {
    onState?.(lab.result, lab.power, lab.circuit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lab]);

  // 진단을 바깥(안전 실습)으로 알리고, 위험·주의는 실수 노트에 남긴다
  const topCode = lab.issues[0].code;
  useEffect(() => {
    onIssues?.(lab.issues, lab.power);
    const t = lab.issues[0];
    if (lab.power && (t.level === "danger" || t.level === "warn") && t.code !== "unconnected") progress.mistake({ code: t.code, title: t.title, why: t.why });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topCode, lab.power]);

  /* ── 단축키 ── */
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    const mod = isMac() ? e.metaKey : e.ctrlKey;
    const k = e.key.toLowerCase();
    const stop = () => e.preventDefault();
    if (mod && k === "z" && !e.shiftKey) return stop(), undo();
    if ((mod && k === "z" && e.shiftKey) || (e.ctrlKey && k === "y")) return stop(), redo();
    if (mod && k === "c") return copy() && stop();
    if (mod && k === "x") return copy() && (stop(), removeSel("잘라내기"));
    if (mod && k === "v") return stop(), paste();
    if (mod && k === "d") return stop(), copy() && paste();
    if (mod && k === "s") return stop(), save();
    if (e.shiftKey && e.altKey && (k === "f" || e.code === "KeyF")) return stop(), tidy();
    if (mod || e.altKey) return;
    if (k === "delete" || k === "backspace") return sel && (stop(), removeSel());
    if (k === "escape") return setDrag(null), setPending(null), setSel(null), setHelp(false);
    if (k === "r") return rotate();
    if (k === " ") return stop(), run(!lab.power);
    if (k === "?" || (e.shiftKey && k === "/")) return setHelp((h) => !h);
    const step = e.shiftKey ? GRID * 5 : GRID;
    if (k === "arrowleft") return selPart && (stop(), nudge(-step, 0));
    if (k === "arrowright") return selPart && (stop(), nudge(step, 0));
    if (k === "arrowup") return selPart && (stop(), nudge(0, -step));
    if (k === "arrowdown") return selPart && (stop(), nudge(0, step));
    const n = Number(k);
    if (n >= 1 && n <= HOTKEYS.length) return addEntry(ENTRY[HOTKEYS[n - 1]]);
    if (k === "m") return setMeter((m) => !m), setProbe({ red: null, black: null });
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  /* ── 동작 기록: 출력(불 켜짐·꺼짐, 탐, 경고)이 바뀌면 남긴다 ── */
  const prevOut = useRef<{ lit: Set<string>; burned: Set<string>; top: string }>({ lit: new Set(), burned: new Set(), top: lab.issues[0].code });
  useEffect(() => {
    const lit = new Set(lab.power ? Object.entries(r.brightness).filter(([, b]) => b > 0.05).map(([id]) => id) : []);
    const burned = new Set(c.parts.filter((p) => p.burned).map((p) => p.id));
    const p = prevOut.current;
    for (const id of lit) if (!p.lit.has(id)) tl.push("on", `${id} 켜짐`);
    if (lit.size && !p.lit.size && touched.current) progress.built();
    for (const id of p.lit) if (!lit.has(id) && c.parts.some((x) => x.id === id) && !burned.has(id)) tl.push("off", `${id} 꺼짐`);
    for (const id of burned) if (!p.burned.has(id)) tl.push("danger", `${id} 탐`);
    const top = lab.issues[0];
    if (top.code !== p.top && lab.power && (top.code === "short" || top.code === "led-bright" || top.code === "res-hot")) tl.push(top.level === "danger" ? "danger" : "warn", top.code === "short" ? "합선" : top.code === "led-bright" ? "LED 너무 밝음" : "저항 뜨거움");
    prevOut.current = { lit, burned, top: top.code };
  }, [lab, r.brightness, c.parts, tl]);

  /* ── 포인터 ── */
  const toSvg = (e: React.PointerEvent) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    const p = m ? pt.matrixTransform(m.inverse()) : pt;
    return { x: p.x, y: p.y };
  };
  const nearestTerm = (x: number, y: number, from: { p: string; t: Term }) => {
    let best: { p: string; t: Term; d: number } | null = null;
    for (const p of c.parts)
      for (const t of termsOf(p)) {
        const tp = termPos(p, t);
        const d = Math.hypot(tp.x - x, tp.y - y);
        if (d < 24 && (!best || d < best.d)) best = { p: p.id, t, d };
      }
    if (!best) return null;
    const same = best.p === from.p && best.t === from.t;
    const dup = c.wires.some((w) => (w.a.p === from.p && w.a.t === from.t && w.b.p === best!.p && w.b.t === best!.t) || (w.b.p === from.p && w.b.t === from.t && w.a.p === best!.p && w.a.t === best!.t));
    return { p: best.p, t: best.t, ok: !same && !dup };
  };
  const connect = (from: { p: string; t: Term }, to: { p: string; t: Term }) => {
    const same = from.p === to.p && from.t === to.t;
    const dup = c.wires.some((w) => (w.a.p === from.p && w.a.t === from.t && w.b.p === to.p && w.b.t === to.t) || (w.b.p === from.p && w.b.t === from.t && w.a.p === to.p && w.a.t === to.t));
    if (same || dup) return sfx.warn(), say(same ? "같은 단자입니다. 다른 단자를 누릅니다" : "이미 이어진 단자입니다");
    const id = `w${seq.current++}`;
    edit({ ...c, wires: [...c.wires, { id, a: from, b: to, routed: true }] }, `${from.p}–${to.p} 잇기`);
  };
  /** 단자를 눌렀을 때: 전압계면 리드, 아니면 잇기 (누르고 → 다른 단자 누르기, 또는 끌어서 놓기) */
  const onTerminal = (e: React.PointerEvent<SVGElement>, pid: string, t: Term) => {
    e.stopPropagation();
    const key = termKey(pid, t);
    if (meter) {
      sfx.click();
      setProbe((pr) => (!pr.red || (pr.red && pr.black) ? { red: key, black: null } : { ...pr, black: key }));
      return;
    }
    if (pending) {
      connect(pending, { p: pid, t });
      setPending(null);
      return;
    }
    svgRef.current?.setPointerCapture(e.pointerId);
    const tp = termPos(c.parts.find((x) => x.id === pid)!, t);
    sfx.click();
    setDrag({ kind: "wire", from: { p: pid, t }, trail: [{ x: tp.x, y: tp.y }], snap: null });
  };
  const pushDown = (id: string, down: boolean) => {
    const p = c.parts.find((x) => x.id === id);
    if (!p || !!p.on === down) return;
    if (down) tl.push("in", `${id} 누름`);
    commit({ ...c, parts: c.parts.map((x) => (x.id === id ? { ...x, on: down } : x)) }, lab.power, down ? "press" : undefined);
  };

  const onMove = (e: React.PointerEvent) => {
    if (pending && !drag) {
      const pt = toSvg(e);
      setMouse(pt);
      return;
    }
    if (!drag) return;
    const pt = toSvg(e);
    if (drag.kind === "part") {
      const nx = Math.max(60, Math.min(W - 60, Math.round((pt.x - drag.dx) / GRID) * GRID));
      const ny = Math.max(60, Math.min(H - 60, Math.round((pt.y - drag.dy) / GRID) * GRID));
      setLab((l) => ({ ...l, circuit: { ...l.circuit, parts: l.circuit.parts.map((p) => (p.id === drag.id ? { ...p, x: nx, y: ny } : p)) } }));
      if (!drag.moved) setDrag({ ...drag, moved: true });
    } else {
      const last = drag.trail[drag.trail.length - 1];
      const trail = Math.hypot(last.x - pt.x, last.y - pt.y) > 6 ? [...drag.trail, pt].slice(-60) : drag.trail;
      setDrag({ ...drag, trail, snap: nearestTerm(pt.x, pt.y, drag.from) });
    }
  };
  const onUp = () => {
    if (!drag) return;
    if (drag.kind === "part" && drag.moved) edit(lab.circuit, "", drag.orig);
    if (drag.kind === "wire" && drag.snap?.ok) connect(drag.from, { p: drag.snap.p, t: drag.snap.t });
    else if (drag.kind === "wire" && drag.trail.length <= 2) {
      // 끌지 않고 눌렀다 뗐으면: 다음 단자를 누를 때까지 점선이 따라온다
      setPending(drag.from);
      setMouse(drag.trail[0]);
    } else if (drag.kind === "wire" && drag.snap && !drag.snap.ok) sfx.warn();
    setDrag(null);
  };

  useEffect(() => {
    const up = () => {
      const held = lab.circuit.parts.filter((p) => p.type === "push" && p.on);
      if (held.length) commit({ ...lab.circuit, parts: lab.circuit.parts.map((p) => (p.type === "push" ? { ...p, on: false } : p)) }, lab.power);
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  });

  /* ── 그리기 준비 ── */
  const issues = lab.issues;
  const top = issues[0];
  const problem = top.level === "danger" || top.level === "warn";
  const hl = new Set(top.ids);
  const focusOn = focus && problem && hl.size > 0;
  const op = (id: string) => (focusOn && !hl.has(id) ? 0.18 : 1);
  // 도면 오른쪽 팝업: 합선, 회로 개방, 정상 동작 세 가지일 때만 띄운다 (Volume. 1 진단 카드)
  const popKind: "short" | "open" | "ok" | null = !lab.power || !c.parts.length ? null : issues.some((i) => i.code === "short") ? "short" : top.code === "ok" ? "ok" : ["open", "switch-off", "unconnected"].includes(top.code) ? "open" : null;
  const popIssue = popKind === "short" ? issues.find((i) => i.code === "short")! : top;
  useEffect(() => {
    if (popKind !== popClosed) setPopClosed(null);
  }, [popKind]); // eslint-disable-line react-hooks/exhaustive-deps
  const paths = wirePaths(c);
  const ghostPaths = useMemo(() => (before ? wirePaths(before.circuit) : {}), [before]);
  const open = unconnected(c);
  const termWireCount = (pid: string, t: Term) => c.wires.filter((w) => (w.a.p === pid && w.a.t === t) || (w.b.p === pid && w.b.t === t)).length;
  const FAULT = VOLTAIC_WIRE_ENGINE_V4.colors.FAULT;
  const plusSide = (() => {
    const set = new Set<string>();
    const batt = c.parts.find((p) => p.type === "battery");
    if (!batt) return set;
    const frontier = [termKey(batt.id, "b")];
    const seen = new Set(frontier);
    while (frontier.length) {
      const k = frontier.pop()!;
      for (const w of c.wires) {
        const ka = termKey(w.a.p, w.a.t);
        const kb = termKey(w.b.p, w.b.t);
        if (ka !== k && kb !== k) continue;
        set.add(w.id);
        const other = ka === k ? kb : ka;
        const [pid] = other.split(".");
        const part = c.parts.find((p) => p.id === pid);
        if (!part || part.type === "battery") continue;
        const pass = part.type === "switch" || part.type === "push" || part.type === "resistor";
        for (const n of [other, ...(pass ? [termKey(pid, other.endsWith(".a") ? "b" : "a")] : [])]) {
          if (seen.has(n)) continue;
          seen.add(n);
          frontier.push(n);
        }
      }
    }
    return set;
  })();

  // 정렬 가이드선: 옮기는 부품의 가운데·단자가 다른 부품과 줄이 맞으면 얇은 점선
  const guides = (() => {
    if (drag?.kind !== "part" || !drag.moved) return [];
    const me = c.parts.find((p) => p.id === drag.id);
    if (!me) return [];
    const out: { d: string }[] = [];
    const mine = [me, ...termsOf(me).map((t) => termPos(me, t))];
    for (const o of c.parts) {
      if (o.id === me.id) continue;
      const theirs = [o, ...termsOf(o).map((t) => termPos(o, t))];
      for (const a of mine)
        for (const b of theirs) {
          if (a.x === b.x) out.push({ d: `M${a.x} ${Math.min(a.y, b.y) - 30} V${Math.max(a.y, b.y) + 30}` });
          if (a.y === b.y) out.push({ d: `M${Math.min(a.x, b.x) - 30} ${a.y} H${Math.max(a.x, b.x) + 30}` });
        }
    }
    return [...new Map(out.map((g) => [g.d, g])).values()].slice(0, 6);
  })();

  const nowSnap = snapOf(lab);
  /** 작업판 부품 이름 옆 작은 글씨: 저항값, 전류계 값, 빛 밝기, 콘덴서 전압, 코일과 서보 상태 */
  const boardNote = (p: FPart) => {
    if (p.burned) return "탐";
    const on = lab.power && r.ran;
    if (p.type === "resistor") return ohmLabel((p.ohms ?? 470) as Ohms);
    if (p.type === "ammeter") return on ? fmtI(Math.abs(r.partI[p.id] ?? 0)) : "0 mA";
    if (p.type === "cds") return `빛 ${Math.round((p.light ?? 1) * 100)}%, ${fmtOhm(cdsOhms(p.light))}`;
    if (p.type === "capacitor") return `${(p.vc ?? 0).toFixed(1)}V 충전`;
    if (p.type === "relay") return on && (r.brightness[p.id] ?? 0) >= 1 ? "코일 동작" : "";
    if (p.type === "servo") return on && (r.brightness[p.id] ?? 0) > 0 ? ((r.brightness[p.id] ?? 0) >= 1 ? "90°" : "0°") : "";
    return "";
  };
  const fmtI = (a: number) => (a >= 1 ? `${a.toFixed(2)} A` : `${(a * 1000).toFixed(1)} mA`);
  const qq = query.trim();
  const catalog = CATALOG.map((g) => ({ ...g, items: g.items.filter((e) => !qq || e.name.includes(qq) || g.cat.includes(qq)) })).filter((g) => g.items.length);

  return (
    <div className={lean ? "grid gap-4" : "grid gap-4 lg:grid-cols-[208px_minmax(0,1fr)]"}>
      {/* ── 왼쪽: 부품 ── */}
      {!lean && (
      <aside className="flex flex-col self-start rounded-md border border-line bg-surface ">
        <div className="border-b border-line px-4 py-3">
          <div className="flex items-baseline justify-between">
            <span className="text-body font-bold">부품</span>
            <span className="num text-caption text-ink-3">{Object.keys(ENTRY).length}개</span>
          </div>
          <label className="mt-2 block">
            <span className="sr-only">부품 찾기</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="부품 이름 찾기" className="h-9 w-full rounded-sm border border-line-strong bg-surface px-3 text-body placeholder:text-ink-disabled focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-soft" />
          </label>
        </div>
        <div className="flex flex-col p-2">
          {catalog.map((g) => (
            <details key={g.cat} open={!!qq || g.cat === "전원" || g.cat === "빛"} className="group border-b border-line last:border-b-0">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-sm px-2 py-2.5 text-body font-bold hover:bg-surface-sunken">
                {g.cat}
                <span className="flex items-center gap-2 text-caption text-ink-3">
                  {g.items.length}
                  <svg viewBox="0 0 12 12" width="12" height="12" className="transition-transform group-open:rotate-180" aria-hidden>
                    <path d="M2 4 L6 8 L10 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </span>
              </summary>
              <ul className="flex flex-col gap-0.5 pb-2">
                {g.items.map((e) => {
                  const hk = HOTKEYS.indexOf(e.key);
                  return (
                    <li key={e.key}>
                      <button onClick={() => addEntry(e)} className="v-press group/btn flex w-full items-center gap-2.5 rounded-sm border border-transparent px-1.5 py-1.5 text-left hover:border-primary-hover hover:bg-primary-soft">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                          <PartIcon id={e.img} size={36} />
                        </span>
                        <span className="min-w-0 flex-1 text-body font-semibold">{e.name}</span>
                        {hk >= 0 && <kbd className="num hidden h-5 min-w-5 items-center justify-center rounded-[3px] border border-line bg-surface-sunken px-1 text-[11px] text-ink-3 sm:flex">{hk + 1}</kbd>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
          {!catalog.length && <p className="px-2 py-3 text-caption text-ink-3">“{query}”에 맞는 부품이 없습니다.</p>}
        </div>
        {preset && (
          <div className="mt-auto border-t border-line px-4 py-3">
            <p className="text-caption font-semibold text-ink-2">처음 상태로</p>
            <button onClick={() => (setSel(null), setBefore(null), tl.clear(), edit({ ...centered(preset.circuit), wires: [] }, `${preset.name} 처음 상태`))} className="v-press mt-2 w-full rounded-sm border border-line px-2.5 py-1.5 text-left hover:border-primary-hover">
              <span className="block text-body font-semibold">{preset.name}</span>
            </button>
          </div>
        )}
      </aside>
      )}

      {/* ── 가운데: 작업판 ── */}
      <main className="min-w-0">
        <div className="overflow-hidden rounded-md border border-line-strong bg-surface shadow-panel">
          {/* 제어반 · 편집 도구 (4단계 전선 배선하기에서는 빼고, 제어반만 작업판 가운데에 둔다) */}
          {!lean && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex items-end gap-3 rounded-md border border-line bg-surface-sunken px-3 py-2">
              <PanelButton code="PB1" label="실행" color="green" pressed={lab.power} onClick={() => run(true)} />
              <PanelButton code="PB2" label="정지" color="red" pressed={!lab.power} onClick={() => run(false)} />
              <span className="mx-1 h-12 w-px bg-line-strong" />
              {(() => {
                const light = c.parts.find((p) => p.type === "led") ?? c.parts.find((p) => p.type === "lamp");
                return <LedIndicator code={light?.id ?? "LED"} on={!!light && lab.power && (r.brightness[light.id] ?? 0) > 0.25} />;
              })()}
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="편집 도구">
              <ToolButton label="되돌리기" keys="⌘Z" onClick={undo} disabled={!past.length} icon="M7 7 3 11l4 4M3 11h11a5 5 0 0 1 0 10h-3" />
              <ToolButton label="다시" keys="⌘⇧Z" onClick={redo} disabled={!future.length} icon="m17 7 4 4-4 4m4-4H10a5 5 0 0 0 0 10h3" />
              <span className="mx-1 h-6 w-px bg-line" />
              <ToolButton label="정리" keys="⇧⌥F" onClick={tidy} icon="M4 6h16M4 12h10M4 18h16" />
              <ToolButton label="지우기" keys="Del" onClick={() => removeSel()} disabled={!sel} icon="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
              <ToolButton label="비우기" onClick={resetAll} disabled={!c.parts.length} icon="M4 4h16v16H4zM9 9l6 6M15 9l-6 6" />
              <span className="mx-1 h-6 w-px bg-line" />
              <button onClick={() => (setMeter((m) => !m), setProbe({ red: null, black: null }), setPending(null))} aria-pressed={meter} title="전압계 (M): 두 점 사이 전압을 재는 점검 도구" className={`v-press inline-flex h-9 items-center gap-1.5 rounded-sm border px-2.5 text-caption font-semibold ${meter ? "border-primary bg-primary text-primary-ink" : "border-line-strong bg-surface text-ink-2 hover:border-primary-hover hover:text-primary"}`}>
                <VoltIcon />
                전압계
              </button>
              <button onClick={() => setHelp((h) => !h)} aria-expanded={help} className={`${btn.ghost} h-9 px-2.5 text-caption`}>
                단축키 <kbd className="num rounded-[3px] border border-line px-1 text-[11px]">?</kbd>
              </button>
            </div>
          </div>
          )}

          <StatusStrip tone={top.level} title={top.title} hint={top.why} pulse={lab.pulse} onCause={problem && hl.size ? () => setFocus((f) => !f) : undefined} causeOn={focusOn} />
          {meter && (
            <div className="flex flex-wrap items-center gap-4 border-b border-line bg-surface-sunken px-4 py-2.5">
              <span className="flex items-center gap-2 text-body font-bold text-ink">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white">
                  <VoltIcon />
                </span>
                전압계
              </span>
              <span className="num min-w-[110px] text-[26px] font-bold leading-none tabular-nums">
                {probe.red && probe.black && lab.power && r.ran ? ((r.nodeV[probe.red] ?? 0) - (r.nodeV[probe.black] ?? 0)).toFixed(2) : "--.--"}
                <span className="ml-1 text-lead text-ink-3">V</span>
              </span>
              <span className="min-w-0 flex-1 text-caption text-ink-2">
                <b className="text-ink">점검할 때 쓰는 도구입니다.</b> 두 단자에 빨강, 검정 리드를 대면 그 사이 전압이 나옵니다.{" "}
                {!lab.power ? "PB1을 누른 뒤에 잽니다." : !probe.red ? "빨강 리드를 댈 단자를 누릅니다." : !probe.black ? "검정 리드를 댈 단자를 누릅니다." : `빨강 ${probe.red.replace(".", " ")}, 검정 ${probe.black.replace(".", " ")}`}
              </span>
            </div>
          )}

          {/* 고른 것: 부품이나 전선을 누르면 여기서 바꾼다 (카드 대신 한 줄) */}
          {sel && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line bg-surface-sunken px-4 py-2.5">
              {selPart ? (
                <>
                  <span className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-surface">
                      <PartIcon id={imgOf(selPart, false)} size={30} />
                    </span>
                    <span>
                      <span className="num block text-body font-bold leading-tight">{selPart.id}</span>
                      <span className="block text-caption text-ink-3">{nameOf(selPart)}</span>
                    </span>
                  </span>
                  {selPart.type === "battery" && <Seg label="건전지 전압" value={selPart.volts ?? 9} options={[1.5, 3, 6, 9] as const} onChange={(x) => patchSel({ volts: x }, `${selPart.id} ${x}V`)} render={(x) => `${x}V`} />}
                  {selPart.type === "resistor" && selPart.look !== "potentiometer" && <Seg label="저항값" value={selPart.ohms ?? 470} options={RES_OPTIONS as unknown as number[]} onChange={(x) => setOhms(x as Ohms)} render={fmtOhm} />}
                  {selPart.look === "potentiometer" && <PotSlider part={selPart} onChange={(o) => livePatch(selPart.id, { ohms: o })} />}
                  {selPart.type === "cds" && <LightSlider part={selPart} onChange={(x) => livePatch(selPart.id, { light: x })} />}
                  {lab.power && r.ran && (
                    <span className="num text-caption text-ink-2">
                      {Math.abs(r.partV[selPart.id] ?? 0).toFixed(2)} V / {fmtI(Math.abs(r.partI[selPart.id] ?? 0))}
                    </span>
                  )}
                  <span className="ml-auto flex flex-wrap gap-2">
                    <button onClick={rotate} className={`${btn.secondary} v-press h-8 px-3 text-caption`}>
                      90° 돌리기 <kbd className="num text-ink-3">R</kbd>
                    </button>
                    <button onClick={() => copy() && paste()} className={`${btn.secondary} v-press h-8 px-3 text-caption`}>
                      복제
                    </button>
                    {selPart.burned && (
                      <button onClick={renew} className={`${btn.primary} v-press h-8 px-3 text-caption`}>
                        새 부품으로 바꾸기
                      </button>
                    )}
                    <button onClick={() => removeSel()} className={`${btn.danger} v-press h-8 px-3 text-caption`}>
                      지우기
                    </button>
                  </span>
                </>
              ) : (
                <>
                  <span className="text-body font-semibold">전선 {sel}</span>
                  <button onClick={() => removeSel()} className={`${btn.danger} v-press ml-auto h-8 px-3 text-caption`}>
                    전선 지우기
                  </button>
                </>
              )}
            </div>
          )}

          {/* 예제 실험 조절: 전압, 저항값, 빛 밝기, 가변저항 */}
          {mission && (mission.volts.length > 1 || mission.ohms || mission.light || mission.pot) && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line bg-surface-sunken px-4 py-2.5" aria-label="실험 조절">
              <span className="text-caption font-bold text-ink-2">실험 조절</span>
              {mission.volts.length > 1 &&
                (() => {
                  const bt = c.parts.find((p) => p.type === "battery");
                  return bt ? <Seg label="건전지 전압" value={bt.volts ?? 9} options={mission.volts} onChange={(x) => patchParts([bt.id], { volts: x }, `${bt.id} ${x}V`)} render={(x) => `${x}V`} /> : null;
                })()}
              {mission.ohms &&
                (() => {
                  const ids = mission.ohms.ids.filter((id) => c.parts.some((p) => p.id === id));
                  const cur = c.parts.find((p) => p.id === ids[0]);
                  return cur ? <Seg label={`저항값 (${ids.join(", ")})`} value={(cur.ohms ?? 330) as number} options={mission.ohms.options} onChange={(x) => patchParts(ids, { ohms: x }, `${ids.join(", ")} ${ohmLabel(x as Ohms)}`)} render={(x) => ohmLabel(x as Ohms)} /> : null;
                })()}
              {mission.light &&
                (() => {
                  const p = c.parts.find((x) => x.id === mission.light);
                  return p ? <LightSlider part={p} onChange={(x) => livePatch(p.id, { light: x })} /> : null;
                })()}
              {mission.pot &&
                (() => {
                  const p = c.parts.find((x) => x.id === mission.pot);
                  return p ? <PotSlider part={p} onChange={(o) => livePatch(p.id, { ohms: o })} /> : null;
                })()}
              {lab.power && r.ran && <span className="num ml-auto text-caption font-bold text-ink">전류 {fmtI(Math.abs(r.batteryI))}</span>}
            </div>
          )}

          {/* 도면 */}
          <div className="blueprint relative touch-none">
            {lean && (
              <div className="pointer-events-none absolute inset-x-0 top-[83%] z-10 flex -translate-y-1/2 justify-center">
            <div className="pointer-events-auto flex items-end gap-3 rounded-md border-2 border-ink bg-surface px-3 py-2 shadow-panel">
              <PanelButton code="PB1" label="실행" color="green" pressed={lab.power} onClick={() => run(true)} />
              <PanelButton code="PB2" label="정지" color="red" pressed={!lab.power} onClick={() => run(false)} />
              <span className="mx-1 h-12 w-px bg-line-strong" />
              {(() => {
                const light = c.parts.find((p) => p.type === "led") ?? c.parts.find((p) => p.type === "lamp");
                return <LedIndicator code={light?.id ?? "LED"} on={!!light && lab.power && (r.brightness[light.id] ?? 0) > 0.25} />;
              })()}
            </div>
              </div>
            )}
            {(lean || mission) && guideTarget && (
              <div className="absolute left-3 top-3 z-10">
                <WireGuide onBoard target={guideTarget} circuit={c} power={lab.power} top={top} labels={mission?.steps} finish={mission?.finish} onReset={() => (setSel(null), setBefore(null), edit({ ...c, wires: [] }, "전선 모두 떼기"))} />
              </div>
            )}
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full select-none"
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerLeave={onUp}
              onPointerDown={(e) => {
                if (e.target !== svgRef.current) return;
                setSel(null);
                setPending(null);
              }}
              role="application"
              aria-label="회로 도면. 부품을 끌어 옮기고, 단자를 누른 뒤 다른 단자를 누르면 전선이 이어집니다."
            >
              <defs>
                <marker id="sim-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 Z" fill={v("primary")} />
                </marker>
                <radialGradient id="sim-glow">
                  <stop offset="0" stopColor="#ff5a4a" stopOpacity="0.55" />
                  <stop offset="1" stopColor="#ff5a4a" stopOpacity="0" />
                </radialGradient>
              </defs>
              <SheetFrame w={W} h={H} cols={10} rows={6} no="VOL-100" name="내 회로" />

              {/* 비교: 아까 회로의 전선을 흐리게 */}
              {ghost && before && Object.values(ghostPaths).map((d, i) => <path key={`g${i}`} d={d} fill="none" stroke={v("ink-3")} strokeWidth={6} strokeOpacity={0.22} strokeDasharray="2 6" strokeLinecap="round" />)}

              {/* 정렬 가이드선 */}
              {guides.map((g) => (
                <path key={g.d} d={g.d} stroke={v("primary-hover")} strokeWidth={1} strokeDasharray="4 4" />
              ))}

              {/* 전선: 늘 90° 직각, 오류는 형광핑크 */}
              {c.wires.map((w) => {
                const d = paths[w.id];
                if (!d) return null;
                const I = r.wireI[w.id] ?? 0;
                const fault = top.level === "danger" && hl.has(w.id);
                const caution = top.level === "warn" && hl.has(w.id);
                const layers = wireLayersForPath(d, plusSide.has(w.id) ? "DC_PLUS" : "DC_MINUS", "thin", 1.6);
                const pts = wirePoints(c, w);
                const flowD = (I >= 0 ? pts : [...pts].reverse()).map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
                const f = flowSpeed(Math.abs(I));
                return (
                  <g key={w.id} opacity={op(w.id)} style={{ transition: "opacity 0.25s" }} onPointerDown={(e) => (e.stopPropagation(), setSel(w.id))} className="cursor-pointer">
                    <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                    {caution && <path d={d} fill="none" stroke={v("warn")} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" className="v-caution" />}
                    {sel === w.id && <path d={d} fill="none" stroke={v("primary")} strokeWidth={9} strokeOpacity={0.35} strokeLinejoin="round" strokeLinecap="round" />}
                    {fault ? <path d={d} fill="none" stroke={FAULT} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" className="v-fault" /> : layers.map((l, i) => <path key={i} d={l.d} fill="none" stroke={l.stroke} strokeWidth={l.strokeWidth} strokeLinejoin="round" strokeLinecap="round" />)}
                    {lab.power && Math.abs(I) > 1e-4 && <Bolts key={`${f.dur.toFixed(2)}${I >= 0}`} d={flowD} dur={f.dur * 0.6} count={Math.max(2, Math.round(f.count / 3))} />}
                  </g>
                );
              })}

              {/* 부품 */}
              {c.parts.map((p) => {
                const act = lab.power && (r.brightness[p.id] ?? 0) > 0.05;
                const lit = act && GLOWS.has(p.type);
                const vertical = p.rot % 180 !== 0;
                const bad = problem && hl.has(p.id);
                return (
                  <g key={p.id} opacity={op(p.id)} style={{ transition: "opacity 0.25s" }}>
                    {lit && <circle cx={p.x} cy={p.y - 6} r={20 + 26 * Math.min(1.3, r.brightness[p.id])} fill="url(#sim-glow)" />}
                    {p.type === "battery" && top.code === "short" && lab.power && (
                      <>
                        <rect x={p.x - 42} y={p.y - 42} width={84} height={84} rx={8} fill={v("danger")} opacity={0.14} className="v-heat" />
                        <HeatWaves x={p.x} y={p.y - 46} />
                      </>
                    )}
                    <g
                      className={drag?.kind === "part" && drag.id === p.id ? "cursor-grabbing" : "cursor-grab"}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture(e.pointerId);
                        const pt = toSvg(e);
                        setSel(p.id);
                        setDrag({ kind: "part", id: p.id, dx: pt.x - p.x, dy: pt.y - p.y, moved: false, orig: c });
                      }}
                    >
                      <path d={vertical ? `M${p.x} ${p.y - LEAD} V${p.y + LEAD}` : `M${p.x - LEAD} ${p.y} H${p.x + LEAD}`} stroke={v("ink-3")} strokeWidth={2} />
                      {p.type === "servo" && (() => {
                        const sp = termPos(p, "c");
                        return <path d={`M${p.x} ${p.y} L${sp.x} ${sp.y}`} stroke={v("ink-3")} strokeWidth={2} />;
                      })()}
                      <rect x={p.x - 40} y={p.y - 40} width={80} height={80} rx={6} fill={sel === p.id ? v("primary-soft") : "transparent"} stroke={sel === p.id ? v("primary") : "transparent"} strokeWidth={1.5} />
                      <g key={bad ? lab.pulse : 0} className={bad ? "v-nudge" : ""} style={{ filter: p.burned ? "grayscale(1) brightness(0.45)" : undefined }}>
                        <g transform={`rotate(${p.type === "led" || p.type === "lamp" ? 0 : p.rot} ${p.x} ${p.y})`}>
                          <PartImg id={imgOf(p, lit)} cx={p.x} cy={p.y} size={IMG_SIZE[p.type]} />
                        </g>
                      </g>
                    </g>
                    {act && p.type === "buzzer" && (
                      <g className="pointer-events-none" stroke={v("primary")} strokeWidth={2.5} fill="none" strokeLinecap="round">
                        {[14, 24, 34].map((rr, i) => (
                          <path key={rr} d={`M${p.x + 22 + rr * 0.3} ${p.y - 26 - rr * 0.6} a${rr} ${rr} 0 0 1 0 ${rr * 1.2}`} className="v-wave" style={{ animationDelay: `${i * 0.15}s` }} />
                        ))}
                      </g>
                    )}
                    {act && p.type === "motor" && (
                      <g className="pointer-events-none" transform={`translate(${p.x} ${p.y - 46})`}>
                        <g className="v-spin" style={{ animationDuration: `${Math.max(0.25, 1.2 / Math.max(0.2, r.brightness[p.id]))}s` }}>
                          <path d="M0 0 L14 -4 L14 4 Z M0 0 L-14 4 L-14 -4 Z" fill={v("primary")} />
                        </g>
                        <circle r={3} fill={v("ink")} />
                      </g>
                    )}
                    {p.type === "servo" && lab.power && (r.brightness[p.id] ?? 0) > 0 && (
                      <g className="pointer-events-none" transform={`translate(${p.x + 46} ${p.y - 40})`}>
                        <circle r={5} fill={v("ink")} />
                        <g style={{ transform: `rotate(${(r.brightness[p.id] ?? 0) >= 1 ? 90 : 0}deg)`, transition: "transform 0.35s" }}>
                          <rect x={-4} y={-26} width={8} height={26} rx={4} fill={v("primary")} />
                        </g>
                      </g>
                    )}
                    {p.type === "relay" && act && <circle cx={p.x} cy={p.y} r={34} fill="none" stroke={v("primary")} strokeWidth={3} className="pointer-events-none v-caution" />}
                    {p.type === "push" && (
                      <g
                        transform={`translate(${p.x} ${p.y + (vertical ? 0 : 48)}) ${vertical ? "translate(50 0)" : ""}`}
                        className="cursor-pointer"
                        role="button"
                        aria-label={`${p.id} 누름 버튼, 누르는 동안만 이어집니다`}
                        onPointerDown={(e) => (e.stopPropagation(), pushDown(p.id, true))}
                      >
                        <circle r={13} fill={v("surface")} stroke={v("line-strong")} strokeWidth={2} />
                        <circle r={9} fill={p.on ? v("primary-strong") : v("primary")} style={{ transform: p.on ? "scale(0.88)" : undefined, transition: "transform 80ms" }} />
                        <text y={30} textAnchor="middle" fontSize={11} fontWeight={700} fill={v("ink-3")}>
                          꾹 누르기
                        </text>
                      </g>
                    )}
                    {p.type === "switch" && (
                      <g transform={`translate(${p.x - 20} ${p.y + (vertical ? 0 : 38)}) ${vertical ? "translate(38 -9)" : ""}`} className="cursor-pointer" onPointerDown={(e) => (e.stopPropagation(), toggleSwitch(p.id))}>
                        <rect width={40} height={18} rx={9} fill={p.on ? v("primary") : v("line-strong")} className="v-knob" />
                        <circle cx={9} cy={9} r={6.5} fill="#fff" className="v-knob" style={{ transform: `translateX(${p.on ? 22 : 0}px)` }} />
                      </g>
                    )}
                    <text x={p.x} y={p.y - 48} textAnchor="middle" fontSize="13" fontWeight={700} fill={v("ink-2")} transform={vertical ? "translate(60 48)" : undefined} className="pointer-events-none">
                      {p.id} <tspan fontWeight={500} fill={v("ink-3")}>{boardNote(p)}</tspan>
                    </text>
                    {termsOf(p).map((t) => {
                      const tp = termPos(p, t);
                      const isOpen = open.some((o) => o.p === p.id && o.t === t);
                      const snapHere = drag?.kind === "wire" && drag.snap?.p === p.id && drag.snap.t === t;
                      const isPending = pending?.p === p.id && pending.t === t;
                      const probed = probe.red === termKey(p.id, t) ? "red" : probe.black === termKey(p.id, t) ? "black" : null;
                      const label = FDEF[p.type][t];
                      const n = termWireCount(p.id, t);
                      return (
                        <g key={t}>
                          {isOpen && <circle cx={tp.x} cy={tp.y} r={10} fill="none" stroke={v("ink-3")} strokeWidth={1.5} strokeDasharray="3 3" />}
                          {snapHere && <circle cx={tp.x} cy={tp.y} r={14} fill="none" stroke={drag.snap!.ok ? v("ok") : v("danger")} strokeWidth={3} />}
                          {isPending && <circle cx={tp.x} cy={tp.y} r={14} fill="none" stroke={v("primary")} strokeWidth={3} className="v-caution" />}
                          {probed && <circle cx={tp.x} cy={tp.y} r={14} fill="none" stroke={probed === "red" ? v("danger") : v("ink")} strokeWidth={3.5} />}
                          <circle cx={tp.x} cy={tp.y} r={16} fill="transparent" className={meter ? "cursor-cell" : "cursor-crosshair"} onPointerDown={(e) => onTerminal(e, p.id, t)} />
                          <circle
                            cx={tp.x}
                            cy={tp.y}
                            r={isPending ? 9 : n >= 2 ? 7 : 8}
                            fill={isPending ? v("primary") : n >= 2 ? v("ink") : "#fff"}
                            stroke={isPending ? v("primary") : v("ink-2")}
                            strokeWidth={2}
                            className="pointer-events-none"
                          />
                          {label && (
                            <g className="pointer-events-none" transform={`translate(${tp.x + (tp.dy ? 20 : tp.dx * 4)} ${tp.y - (tp.dy ? 0 : 22)})`}>
                              <circle r={10} fill={label === "+" ? v("kec-dc-plus") : v("ink")} />
                              <text y={5} textAnchor="middle" fontSize="15" fontWeight={800} fill="#fff" className="num">
                                {label}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* 잇는 중: 지나간 길을 화살표 점선으로 */}
              {drag?.kind === "wire" && drag.trail.length > 1 && <polyline points={drag.trail.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={v("primary")} strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" markerEnd="url(#sim-arrow)" />}

              {pending && mouse && (() => {
                const pp = c.parts.find((x) => x.id === pending.p);
                if (!pp) return null;
                const tp = termPos(pp, pending.t);
                return <line x1={tp.x} y1={tp.y} x2={mouse.x} y2={mouse.y} stroke={v("primary")} strokeWidth={2} strokeDasharray="6 5" className="pointer-events-none" />;
              })()}
              {meter &&
                (["red", "black"] as const).map((lead) => {
                  const key = probe[lead];
                  if (!key) return null;
                  const [pid, t] = key.split(".");
                  const pp = c.parts.find((x) => x.id === pid);
                  if (!pp) return null;
                  const tp = termPos(pp, t as Term);
                  return <path key={lead} d={`M${tp.x} ${tp.y} l14 -26`} stroke={lead === "red" ? v("danger") : v("ink")} strokeWidth={6} strokeLinecap="round" className="pointer-events-none" />;
                })}

              {!c.parts.length && (
                <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="15" fill={v("ink-3")}>
                  왼쪽에서 부품을 고르거나 숫자 1~8을 눌러 보십시오
                </text>
              )}
            </svg>

            {popKind && popClosed !== popKind && (
              <div className="v-strip-in absolute right-3 top-3 z-10 w-[min(320px,calc(100%-24px))] shadow-[2px_2px_0_#111110]" role="alertdialog" aria-live="polite" aria-label="회로 진단">
                <DiagCard
                  level={popKind === "short" ? "danger" : popKind === "open" ? "warn" : "ok"}
                  title={popKind === "short" ? "합선이 발생했습니다. 전원부 과열 위험이 있습니다." : popKind === "open" ? "회로가 개방되어 전류가 흐르지 않습니다." : "회로가 정상 동작합니다."}
                  why={popKind === "ok" ? `현재 ${fmtI(Math.abs(nowSnap.batteryI))}가 안정적으로 흐르며, 밝기는 ${Math.round(nowSnap.bright * 100)}%입니다.` : popIssue.why}
                  todo={popKind === "ok" ? undefined : popIssue.todo || (popKind === "open" ? (popIssue.code === "switch-off" ? "스위치를 닫으십시오" : "끊긴 단자를 이으십시오") : undefined)}
                  action={
                    <div className="flex gap-2">
                      {popKind === "ok" && onNext ? (
                        <button type="button" onClick={onNext} className={`${btn.primary} h-9 flex-1`}>
                          다음 단계로 이동
                        </button>
                      ) : popKind === "ok" ? (
                        <Link href="/learn" className={`${btn.primary} h-9 flex-1`}>
                          다음 단계로 이동
                        </Link>
                      ) : popKind === "open" && popIssue.code === "switch-off" && c.parts.some((p) => p.type === "switch" && popIssue.ids.includes(p.id)) ? (
                        <button onClick={() => c.parts.filter((p) => p.type === "switch" && popIssue.ids.includes(p.id) && !p.on).forEach((p) => toggleSwitch(p.id))} className={`${btn.primary} h-9 flex-1`}>
                          스위치 닫기
                        </button>
                      ) : (
                        <button onClick={() => setFocus((f) => !f)} disabled={!popIssue.ids.length} className={`${popKind === "short" ? btn.danger : btn.secondary} h-9 flex-1 disabled:opacity-40`}>
                          {focusOn ? "원인 표시 끄기" : "원인 부품 보기"}
                        </button>
                      )}
                      <button onClick={() => setPopClosed(popKind)} className={`${btn.secondary} h-9 px-3`} aria-label="진단 닫기">
                        닫기
                      </button>
                    </div>
                  }
                />
              </div>
            )}

            {toast && (
              <div key={toast.id} role="status" className="v-strip-in pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-sm bg-ink px-3 py-1.5 text-caption font-semibold text-white shadow-panel">
                {toast.text}
              </div>
            )}

            {help && (
              <div className="absolute right-3 top-3 w-[300px] rounded-md border border-line bg-surface shadow-panel">
                <div className="flex items-center justify-between border-b border-line px-3 py-2">
                  <span className="text-body font-bold">단축키</span>
                  <button onClick={() => setHelp(false)} className="text-caption text-ink-3 hover:text-primary" aria-label="단축키 닫기">
                    닫기 Esc
                  </button>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 px-3 py-2.5 text-caption">
                  {SHORTCUTS.map(([k, d]) => (
                    <div key={k} className="contents">
                      <dt className="num whitespace-nowrap font-semibold text-ink">{k}</dt>
                      <dd className="text-ink-2">{d}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>

          {!lean && (
          <>
          <Timeline events={tl.events} onClear={tl.clear} />

          {/* 측정값 */}
          <div className="grid grid-cols-3 gap-px border-t border-line bg-line">
            <Readout name="미는 힘" unitName="전압" value={nowSnap.batteryV.toFixed(2)} unit="V" tip="건전지 단자 전압" />
            <Readout
              name="흐르는 양"
              unitName="전류"
              value={nowSnap.batteryI >= 1 ? nowSnap.batteryI.toFixed(2) : (nowSnap.batteryI * 1000).toFixed(1)}
              unit={nowSnap.batteryI >= 1 ? "A" : "mA"}
              tip="건전지에서 나오는 양"
              active
              tone={nowSnap.batteryI > 1.5 ? "danger" : undefined}
            />
            <Readout name="밝기" unitName="빛" value={String(Math.round(nowSnap.bright * 100))} unit="%" tip="가장 밝은 부품 기준" />
          </div>

          {/* 전 vs 후 비교: 위 측정값과 같은 3칸 */}
          <Compare before={before} now={lab.power ? nowSnap : null} ghost={ghost} onGhost={() => setGhost((g) => !g)} onPin={() => (lab.power ? (setBefore(nowSnap), say("지금 값을 '아까'로 기억했습니다")) : say("PB1을 누른 뒤에 기억할 수 있습니다"))} fmtI={fmtI} />
          </>
          )}
        </div>

      </main>

    </div>
  );
}


/** 전압계 아이콘: 동그란 계기에 V */
function VoltIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8 8.5 12 16l4-7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ToolButton({ label, keys, onClick, disabled, icon }: { label: string; keys?: string; onClick(): void; disabled?: boolean; icon: string }) {
  return (
    <button onClick={onClick} disabled={disabled} title={keys ? `${label} (${keys})` : label} className="v-press group inline-flex h-9 items-center gap-1.5 rounded-sm border border-line-strong bg-surface px-2.5 text-caption font-semibold text-ink-2 hover:border-primary-hover hover:text-primary disabled:border-line disabled:text-ink-disabled">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={icon} />
      </svg>
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
    </button>
  );
}

/* ── 전 vs 후 비교: 미는 힘, 흐르는 양, 밝기와 같은 3칸. 바꾸기 직전 값(아까)과 지금 값을 나란히 ── */
function Compare({ before, now, ghost, onGhost, onPin, fmtI }: { before: Snap | null; now: Snap | null; ghost: boolean; onGhost(): void; onPin(): void; fmtI(a: number): string }) {
  const rows: { name: string; unitName: string; a: number | null; b: number | null; fmt(x: number): string }[] = [
    { name: "미는 힘", unitName: "전압", a: before?.batteryV ?? null, b: now?.batteryV ?? null, fmt: (x) => `${x.toFixed(2)} V` },
    { name: "흐르는 양", unitName: "전류", a: before?.batteryI ?? null, b: now?.batteryI ?? null, fmt: fmtI },
    { name: "밝기", unitName: "빛", a: before ? before.bright * 100 : null, b: now ? now.bright * 100 : null, fmt: (x) => `${Math.round(x)} %` },
  ];
  return (
    <section className="border-t border-line" aria-labelledby="cmp-title">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-sunken px-3 py-2">
        <p className="flex items-baseline gap-2">
          <span id="cmp-title" className="text-caption font-bold text-ink">
            전 vs 후
          </span>
          <span className="text-caption text-ink-3">부품을 바꾸기 직전 값이 ‘아까’로 남습니다.</span>
        </p>
        <span className="flex gap-1.5">
          <button onClick={onGhost} disabled={!before} aria-pressed={ghost} className={`${ghost ? btn.primary : btn.secondary} v-press h-7 px-2.5 text-caption disabled:opacity-40`}>
            아까 전선 겹쳐 보기
          </button>
          <button onClick={onPin} className={`${btn.secondary} v-press h-7 px-2.5 text-caption`}>
            지금 값 기억하기
          </button>
        </span>
      </div>
      <div className="grid grid-cols-3 gap-px border-t border-line bg-line">
        {rows.map((row) => {
          const delta = row.a !== null && row.b !== null && row.a > 1e-6 ? ((row.b - row.a) / row.a) * 100 : null;
          return (
            <div key={row.name} className="bg-surface px-3 py-3">
              <p className="flex items-baseline gap-1 text-caption">
                <span className="font-semibold text-ink-2">{row.name}</span>
                <span className="text-ink-3">{row.unitName}</span>
              </p>
              <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 leading-none">
                <span className="num text-body text-ink-3">{row.a !== null ? row.fmt(row.a) : "--"}</span>
                <span className="text-ink-3" aria-hidden>
                  →
                </span>
                <span className="num text-[26px] font-semibold tracking-tight tabular-nums text-ink">{row.b !== null ? row.fmt(row.b) : "--"}</span>
              </p>
              <p className="mt-1.5 text-caption leading-4 text-ink-3">
                {delta === null ? (before ? "PB1을 누르면 비교됩니다" : "아직 ‘아까’ 값이 없습니다") : Math.abs(delta) < 0.5 ? "그대로입니다" : (
                  <span className="font-semibold text-ink">
                    {delta > 0 ? "▲" : "▼"} <span className="num">{Math.abs(delta).toFixed(0)}%</span> {delta > 0 ? "늘었습니다" : "줄었습니다"}
                  </span>
                )}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** 가변저항: 돌리는 손잡이 대신 가로 막대. 100Ω ~ 10kΩ */
function PotSlider({ part, onChange }: { part: FPart; onChange(ohms: number): void }) {
  const o = part.ohms ?? 1000;
  return (
    <label className="flex items-center gap-2 text-caption font-semibold text-ink-2">
      가변저항 {part.id}
      <input type="range" min={0} max={1} step={0.01} value={ohmsToPot(o)} onChange={(e) => onChange(potToOhms(Number(e.target.value)))} className="w-36 accent-[var(--color-ink)]" />
      <span className="num w-16 text-ink">{o >= 1000 ? `${(o / 1000).toFixed(1)}kΩ` : `${o}Ω`}</span>
    </label>
  );
}

/** 빛 센서에 닿는 빛: 0% 어두움 ~ 100% 밝음 */
function LightSlider({ part, onChange }: { part: FPart; onChange(light: number): void }) {
  const x = part.light ?? 1;
  return (
    <label className="flex items-center gap-2 text-caption font-semibold text-ink-2">
      빛 밝기 {part.id}
      <input type="range" min={0} max={1} step={0.01} value={x} onChange={(e) => onChange(Number(e.target.value))} className="w-36 accent-[var(--color-ink)]" />
      <span className="num w-10 text-ink">{Math.round(x * 100)}%</span>
    </label>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OHM_OPTIONS, flowSpeed, ohmLabel, type Ohms } from "../design/circuit";
import { FDEF, GRID, LEAD, SAMPLE, cleanLayout, runFree, termKey, termPos, unconnected, wirePaths, wirePoints, type FCircuit, type FPart, type FType, type Term } from "../design/freeCircuit";
import { sfx } from "../design/sound";
import { VOLTAIC_WIRE_ENGINE_V4, wireLayersForPath } from "../design/wire";
import { Bolts, FREE_PALETTE, PanelButton, PartIcon, PartImg, PilotLamp, Readout, SOUND_OF, Seg, SheetFrame, StatusStrip, Timeline, btn, imgOf, useTimeline, v } from "../design/kit";

/**
 * 회로 만들기: 자유 회로도 편집기 + 실행.
 * 화면 순서는 디자인 시스템 가이드(08 회로 작업판)와 같다: 제어반 → 상태 띠 → 도면 → 동작 기록 → 측정값.
 */

const W = 960;
const H = 540;

const PREFIX: Record<FType, string> = { battery: "BT", switch: "SW", resistor: "R", led: "LED", lamp: "LP" };

/* 예제 회로: 처음 들어와서 바로 눌러 볼 수 있게 */
const EXAMPLES: { id: string; name: string; desc: string; circuit: FCircuit }[] = [
  { id: "flash", name: "손전등", desc: "건전지 · 스위치 · 저항 · LED", circuit: SAMPLE },
  {
    id: "lamp",
    name: "꼬마전구",
    desc: "9V로 3V 전구를 켜려면 저항이 필요해요",
    circuit: {
      parts: [
        { id: "BT1", type: "battery", x: 160, y: 260, rot: 270 },
        { id: "SW1", type: "switch", x: 360, y: 140, rot: 0, on: true },
        { id: "R1", type: "resistor", x: 560, y: 140, rot: 0, ohms: 22 },
        { id: "LP1", type: "lamp", x: 720, y: 260, rot: 90 },
      ],
      wires: [
        { id: "w1", a: { p: "BT1", t: "b" }, b: { p: "SW1", t: "a" }, routed: true },
        { id: "w2", a: { p: "SW1", t: "b" }, b: { p: "R1", t: "a" }, routed: true },
        { id: "w3", a: { p: "R1", t: "b" }, b: { p: "LP1", t: "a" }, routed: true },
        { id: "w4", a: { p: "LP1", t: "b" }, b: { p: "BT1", t: "a" }, routed: true },
      ],
    },
  },
  {
    id: "two",
    name: "LED 두 개",
    desc: "한 줄로 이으면 둘이 같이 켜지고 같이 꺼져요",
    circuit: {
      parts: [
        { id: "BT1", type: "battery", x: 160, y: 280, rot: 270 },
        { id: "R1", type: "resistor", x: 360, y: 140, rot: 0, ohms: 220 },
        { id: "LED1", type: "led", x: 560, y: 140, rot: 0 },
        { id: "LED2", type: "led", x: 720, y: 280, rot: 90 },
      ],
      wires: [
        { id: "w1", a: { p: "BT1", t: "b" }, b: { p: "R1", t: "a" }, routed: true },
        { id: "w2", a: { p: "R1", t: "b" }, b: { p: "LED1", t: "a" }, routed: true },
        { id: "w3", a: { p: "LED1", t: "b" }, b: { p: "LED2", t: "a" }, routed: true },
        { id: "w4", a: { p: "LED2", t: "b" }, b: { p: "BT1", t: "a" }, routed: true },
      ],
    },
  },
];

const STORE_KEY = "voltaic:site:circuit";

/** 예제를 도면 가운데로 옮긴다 (격자 40px에 맞춤) */
function centered(c: FCircuit): FCircuit {
  if (!c.parts.length) return c;
  const xs = c.parts.map((p) => p.x);
  const ys = c.parts.map((p) => p.y);
  const dx = Math.round((W / 2 - (Math.min(...xs) + Math.max(...xs)) / 2) / 40) * 40;
  const dy = Math.round((H / 2 - 20 - (Math.min(...ys) + Math.max(...ys)) / 2) / 40) * 40;
  return { ...c, parts: c.parts.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) };
}
for (const ex of EXAMPLES) ex.circuit = centered(ex.circuit);

type Drag =
  | { kind: "part"; id: string; dx: number; dy: number; moved: boolean; orig: FCircuit }
  | { kind: "wire"; from: { p: string; t: Term }; trail: { x: number; y: number }[]; snap: { p: string; t: Term; ok: boolean } | null }
  | null;

type Snap = { circuit: FCircuit; batteryV: number; batteryI: number; bright: number };

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

const SHORTCUTS: [string, string][] = [
  ["⌘/Ctrl Z", "되돌리기"],
  ["⌘/Ctrl ⇧ Z · Ctrl Y", "다시 하기"],
  ["Delete · Backspace", "고른 것 지우기"],
  ["⌘/Ctrl C · X · V", "복사 · 잘라내기 · 붙여넣기"],
  ["⌘/Ctrl D", "복제"],
  ["R", "90° 돌리기"],
  ["← ↑ → ↓", "옮기기 (⇧ 함께: 크게)"],
  ["Space", "실행 / 정지 (PB1·PB2)"],
  ["1 ~ 5", "부품 놓기"],
  ["⇧ Alt F", "깔끔하게 정리"],
  ["⌘/Ctrl S", "이 브라우저에 저장"],
  ["Esc", "선택 해제 · 잇기 취소"],
  ["?", "단축키 보기"],
];

export default function Simulator() {
  const [lab, setLab] = useState(() => ({ ...runFree(EXAMPLES[0].circuit, false), power: false, pulse: 0 }));
  const [past, setPast] = useState<FCircuit[]>([]);
  const [future, setFuture] = useState<FCircuit[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag>(null);
  const [focus, setFocus] = useState(false);
  const [before, setBefore] = useState<Snap | null>(null);
  const [ghost, setGhost] = useState(false);
  const [help, setHelp] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [example, setExample] = useState("flash");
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
  const commit = (next: FCircuit, power: boolean, cue?: keyof typeof sfx) => {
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
    say("되돌렸어요");
  };
  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setFuture(future.slice(1));
    setPast((p) => [...p, c]);
    tl.push("in", "다시 하기");
    commit(next, false, lab.power ? "off" : "click");
    say("다시 했어요");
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
  const addPart = (type: FType) => {
    const id = nextId(type);
    const at = freeSpot();
    edit({ ...c, parts: [...c.parts, { id, type, x: at.x, y: at.y, rot: 0, ohms: type === "resistor" ? 470 : undefined, on: type === "switch" ? true : undefined }] }, `${id} 놓기`);
    setSel(id);
  };
  const removeSel = (verb = "지우기") => {
    if (!sel) return;
    edit({ parts: c.parts.filter((p) => p.id !== sel), wires: c.wires.filter((w) => w.id !== sel && w.a.p !== sel && w.b.p !== sel) }, `${sel} ${verb}`);
    setSel(null);
  };
  const patchSel = (patch: Partial<FPart>, note: string) => sel && edit({ ...c, parts: c.parts.map((p) => (p.id === sel ? { ...p, ...patch } : p)) }, note);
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
  const loadExample = (id: string) => {
    const ex = EXAMPLES.find((e) => e.id === id)!;
    setExample(id);
    setSel(null);
    setBefore(null);
    tl.clear();
    edit(ex.circuit, `예제: ${ex.name}`);
  };
  const resetAll = () => {
    setSel(null);
    setBefore(null);
    tl.clear();
    edit({ parts: [], wires: [] }, "모두 비우기");
    say("빈 도면이에요. 왼쪽에서 부품을 골라 보세요");
  };
  const copy = () => {
    if (!selPart) return false;
    clip.current = selPart;
    say(`${selPart.id} 복사했어요`);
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
      say("이 브라우저에 저장했어요");
    } catch {
      say("저장할 수 없는 환경이에요");
    }
  };

  // 저장해 둔 회로가 있으면 불러오기
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as FCircuit;
      if (!Array.isArray(saved.parts)) return;
      setLab((l) => ({ ...l, ...runFree(saved, false), power: false }));
      setExample("");
      setToast({ id: Date.now(), text: "저장해 둔 회로를 불러왔어요" });
    } catch {
      /* 저장소를 못 쓰면 예제로 시작 */
    }
  }, []);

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
    if (k === "escape") return setDrag(null), setSel(null), setHelp(false);
    if (k === "r") return rotate();
    if (k === " ") return stop(), run(!lab.power);
    if (k === "?" || (e.shiftKey && k === "/")) return setHelp((h) => !h);
    const step = e.shiftKey ? GRID * 5 : GRID;
    if (k === "arrowleft") return selPart && (stop(), nudge(-step, 0));
    if (k === "arrowright") return selPart && (stop(), nudge(step, 0));
    if (k === "arrowup") return selPart && (stop(), nudge(0, -step));
    if (k === "arrowdown") return selPart && (stop(), nudge(0, step));
    const n = Number(k);
    if (n >= 1 && n <= FREE_PALETTE.length) return addPart(FREE_PALETTE[n - 1].type);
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
      for (const t of ["a", "b"] as Term[]) {
        const tp = termPos(p, t);
        const d = Math.hypot(tp.x - x, tp.y - y);
        if (d < 24 && (!best || d < best.d)) best = { p: p.id, t, d };
      }
    if (!best) return null;
    const same = best.p === from.p && best.t === from.t;
    const dup = c.wires.some((w) => (w.a.p === from.p && w.a.t === from.t && w.b.p === best!.p && w.b.t === best!.t) || (w.b.p === from.p && w.b.t === from.t && w.a.p === best!.p && w.a.t === best!.t));
    return { p: best.p, t: best.t, ok: !same && !dup };
  };
  const onMove = (e: React.PointerEvent) => {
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
    if (drag.kind === "wire" && drag.snap?.ok) {
      const id = `w${seq.current++}`;
      edit({ ...c, wires: [...c.wires, { id, a: drag.from, b: { p: drag.snap.p, t: drag.snap.t }, routed: true }] }, `${drag.from.p}–${drag.snap.p} 잇기`);
    } else if (drag.kind === "wire" && drag.snap && !drag.snap.ok) sfx.warn();
    setDrag(null);
  };

  /* ── 그리기 준비 ── */
  const issues = lab.issues;
  const top = issues[0];
  const problem = top.level === "danger" || top.level === "warn";
  const hl = new Set(top.ids);
  const focusOn = focus && problem && hl.size > 0;
  const op = (id: string) => (focusOn && !hl.has(id) ? 0.18 : 1);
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
        const pass = part.type === "switch" || part.type === "resistor";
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
    const mine = [me, ...(["a", "b"] as Term[]).map((t) => termPos(me, t))];
    for (const o of c.parts) {
      if (o.id === me.id) continue;
      const theirs = [o, ...(["a", "b"] as Term[]).map((t) => termPos(o, t))];
      for (const a of mine)
        for (const b of theirs) {
          if (a.x === b.x) out.push({ d: `M${a.x} ${Math.min(a.y, b.y) - 30} V${Math.max(a.y, b.y) + 30}` });
          if (a.y === b.y) out.push({ d: `M${Math.min(a.x, b.x) - 30} ${a.y} H${Math.max(a.x, b.x) + 30}` });
        }
    }
    return [...new Map(out.map((g) => [g.d, g])).values()].slice(0, 6);
  })();

  const nowSnap = snapOf(lab);
  const fmtI = (a: number) => (a >= 1 ? `${a.toFixed(2)} A` : `${(a * 1000).toFixed(1)} mA`);
  const palette = FREE_PALETTE.map((f, i) => ({ ...f, key: i + 1 })).filter((f) => !query.trim() || FDEF[f.type].name.includes(query.trim()) || f.desc.includes(query.trim()));

  return (
    <div className="mx-auto grid max-w-[1440px] gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[232px_minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)_272px]">
      {/* ── 왼쪽: 부품 ── */}
      <aside className="flex flex-col rounded-md border border-line bg-surface lg:sticky lg:top-20 lg:max-h-[calc(100vh-96px)]">
        <div className="border-b border-line px-4 py-3">
          <div className="flex items-baseline justify-between">
            <span className="text-body font-bold">부품</span>
            <span className="num text-caption text-ink-3">{FREE_PALETTE.length}개</span>
          </div>
          <label className="mt-2 block">
            <span className="sr-only">부품 찾기</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="부품 이름 찾기" className="h-9 w-full rounded-sm border border-line-strong bg-surface px-3 text-body placeholder:text-ink-disabled focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-soft" />
          </label>
        </div>
        <ul className="flex flex-col gap-0.5 overflow-y-auto p-2">
          {palette.map((f) => (
            <li key={f.type}>
              <button onClick={() => addPart(f.type)} className="v-press group flex w-full items-center gap-2.5 rounded-sm border border-transparent px-1.5 py-1.5 text-left hover:border-primary-hover hover:bg-primary-soft">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-surface-sunken">
                  <PartIcon id={f.img} size={36} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold">{FDEF[f.type].name}</span>
                  <span className="block truncate text-caption text-ink-3">{f.desc}</span>
                </span>
                <kbd className="num hidden h-5 min-w-5 items-center justify-center rounded-[3px] border border-line bg-surface-sunken px-1 text-[11px] text-ink-3 group-hover:border-primary-hover sm:flex">{f.key}</kbd>
              </button>
            </li>
          ))}
          {!palette.length && <li className="px-2 py-3 text-caption text-ink-3">“{query}”에 맞는 부품이 없어요.</li>}
        </ul>
        <div className="mt-auto border-t border-line px-4 py-3">
          <p className="text-caption font-semibold text-ink-2">예제 회로</p>
          <div className="mt-2 flex flex-col gap-1">
            {EXAMPLES.map((ex) => (
              <button key={ex.id} onClick={() => loadExample(ex.id)} className={`v-press rounded-sm border px-2.5 py-1.5 text-left ${example === ex.id ? "border-primary bg-primary-soft" : "border-line hover:border-primary-hover"}`}>
                <span className={`block text-body font-semibold ${example === ex.id ? "text-primary" : "text-ink"}`}>{ex.name}</span>
                <span className="block text-caption text-ink-3">{ex.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* ── 가운데: 작업판 ── */}
      <main className="min-w-0">
        <div className="overflow-hidden rounded-md border border-line-strong bg-surface shadow-panel">
          {/* 제어반 · 편집 도구 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex items-end gap-3 rounded-md border border-line bg-surface-sunken px-3 py-2">
              <PanelButton code="PB1" label="실행" color="green" pressed={lab.power} onClick={() => run(true)} />
              <PanelButton code="PB2" label="정지" color="red" pressed={!lab.power} onClick={() => run(false)} />
              <span className="mx-1 h-12 w-px bg-line-strong" />
              <PilotLamp code="RL" label="운전" color="red" on={lab.power} />
              <PilotLamp code="GL" label="정지" color="green" on={!lab.power} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="편집 도구">
              <ToolButton label="되돌리기" keys="⌘Z" onClick={undo} disabled={!past.length} icon="M7 7 3 11l4 4M3 11h11a5 5 0 0 1 0 10h-3" />
              <ToolButton label="다시" keys="⌘⇧Z" onClick={redo} disabled={!future.length} icon="m17 7 4 4-4 4m4-4H10a5 5 0 0 0 0 10h3" />
              <span className="mx-1 h-6 w-px bg-line" />
              <ToolButton label="정리" keys="⇧⌥F" onClick={tidy} icon="M4 6h16M4 12h10M4 18h16" />
              <ToolButton label="지우기" keys="Del" onClick={() => removeSel()} disabled={!sel} icon="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
              <ToolButton label="비우기" onClick={resetAll} disabled={!c.parts.length} icon="M4 4h16v16H4zM9 9l6 6M15 9l-6 6" />
              <span className="mx-1 h-6 w-px bg-line" />
              <button onClick={() => setHelp((h) => !h)} aria-expanded={help} className={`${btn.ghost} h-9 px-2.5 text-caption`}>
                단축키 <kbd className="num rounded-[3px] border border-line px-1 text-[11px]">?</kbd>
              </button>
            </div>
          </div>

          <StatusStrip tone={top.level} title={top.title} hint={top.why} pulse={lab.pulse} onCause={problem && hl.size ? () => setFocus((f) => !f) : undefined} causeOn={focusOn} />

          {/* 도면 */}
          <div className="blueprint relative touch-none">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full select-none"
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerLeave={onUp}
              onPointerDown={(e) => e.target === svgRef.current && setSel(null)}
              role="application"
              aria-label="회로 도면. 부품을 끌어 옮기고, 단자에서 끌어 전선을 이어요."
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
                const lit = lab.power && (r.brightness[p.id] ?? 0) > 0.05;
                const vertical = p.rot % 180 !== 0;
                const bad = problem && hl.has(p.id);
                return (
                  <g key={p.id} opacity={op(p.id)} style={{ transition: "opacity 0.25s" }}>
                    {lit && <circle cx={p.x} cy={p.y - 6} r={20 + 26 * Math.min(1.3, r.brightness[p.id])} fill="url(#sim-glow)" />}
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
                      <rect x={p.x - 34} y={p.y - 34} width={68} height={68} rx={6} fill={sel === p.id ? v("primary-soft") : "transparent"} stroke={sel === p.id ? v("primary") : "transparent"} strokeWidth={1.5} />
                      <g key={bad ? lab.pulse : 0} className={bad ? "v-nudge" : ""} style={{ filter: p.burned ? "grayscale(1) brightness(0.45)" : undefined }}>
                        <g transform={`rotate(${p.type === "led" || p.type === "lamp" ? 0 : p.rot} ${p.x} ${p.y})`}>
                          <PartImg id={imgOf(p, lit)} cx={p.x} cy={p.y} size={p.type === "battery" ? 64 : 60} />
                        </g>
                      </g>
                    </g>
                    {p.type === "switch" && (
                      <g transform={`translate(${p.x - 20} ${p.y + (vertical ? 0 : 30)}) ${vertical ? "translate(30 -9)" : ""}`} className="cursor-pointer" onPointerDown={(e) => (e.stopPropagation(), toggleSwitch(p.id))}>
                        <rect width={40} height={18} rx={9} fill={p.on ? v("primary") : v("line-strong")} className="v-knob" />
                        <circle cx={9} cy={9} r={6.5} fill="#fff" className="v-knob" style={{ transform: `translateX(${p.on ? 22 : 0}px)` }} />
                      </g>
                    )}
                    <text x={p.x} y={p.y - 40} textAnchor="middle" fontSize="11" fontWeight={700} fill={v("ink-2")} transform={vertical ? "translate(52 40)" : undefined} className="pointer-events-none">
                      {p.id} <tspan fontWeight={500} fill={v("ink-3")}>{p.type === "resistor" ? ohmLabel((p.ohms ?? 470) as Ohms) : p.burned ? "탐" : ""}</tspan>
                    </text>
                    {(["a", "b"] as Term[]).map((t) => {
                      const tp = termPos(p, t);
                      const isOpen = open.some((o) => o.p === p.id && o.t === t);
                      const snapHere = drag?.kind === "wire" && drag.snap?.p === p.id && drag.snap.t === t;
                      const label = FDEF[p.type][t];
                      const n = termWireCount(p.id, t);
                      return (
                        <g key={t}>
                          {isOpen && <circle cx={tp.x} cy={tp.y} r={10} fill="none" stroke={v("ink-3")} strokeWidth={1.5} strokeDasharray="3 3" />}
                          {snapHere && <circle cx={tp.x} cy={tp.y} r={12} fill="none" stroke={drag.snap!.ok ? v("ok") : v("danger")} strokeWidth={3} />}
                          <circle
                            cx={tp.x}
                            cy={tp.y}
                            r={n >= 2 ? 5.5 : 6}
                            fill={n >= 2 ? v("ink") : "#fff"}
                            stroke={v("ink-2")}
                            strokeWidth={2}
                            className="cursor-crosshair"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture(e.pointerId);
                              setDrag({ kind: "wire", from: { p: p.id, t }, trail: [{ x: tp.x, y: tp.y }], snap: null });
                            }}
                          />
                          {label && (
                            <text x={tp.x + (tp.dx || 0) * 2 + (tp.dy ? 12 : 0)} y={tp.y - 10} textAnchor="middle" fontSize="12" fontWeight={700} fill={v("ink-2")} className="num pointer-events-none">
                              {label}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* 잇는 중: 지나간 길을 화살표 점선으로 */}
              {drag?.kind === "wire" && drag.trail.length > 1 && <polyline points={drag.trail.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={v("primary")} strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" markerEnd="url(#sim-arrow)" />}

              {!c.parts.length && (
                <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="15" fill={v("ink-3")}>
                  왼쪽에서 부품을 고르거나 숫자 1~5를 눌러 보세요
                </text>
              )}
            </svg>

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
        </div>

        {/* 전 vs 후 비교 */}
        <Compare before={before} now={lab.power ? nowSnap : null} ghost={ghost} onGhost={() => setGhost((g) => !g)} onPin={() => (lab.power ? (setBefore(nowSnap), say("지금 값을 '아까'로 기억했어요")) : say("PB1을 눌러 실행한 뒤에 기억할 수 있어요"))} fmtI={fmtI} />
      </main>

      {/* ── 오른쪽: 고른 것 ── */}
      <aside className="flex flex-col gap-4 lg:col-span-2 xl:col-span-1">
        <div className="rounded-md border border-line bg-surface">
          <div className="border-b border-line px-4 py-3 text-body font-bold">고른 것</div>
          <div className="flex flex-col gap-3 p-4">
            {!sel && <p className="text-caption text-ink-3">부품이나 전선을 누르면 여기서 바꿀 수 있어요. 바꾸면 전원이 먼저 꺼지고, PB1을 다시 눌러야 흘러요.</p>}
            {selPart && (
              <>
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-sm bg-surface-sunken">
                    <PartIcon id={imgOf(selPart, false)} size={40} />
                  </span>
                  <span>
                    <span className="num block text-lead font-bold">{selPart.id}</span>
                    <span className="block text-caption text-ink-3">{FDEF[selPart.type].name}</span>
                  </span>
                </div>
                {selPart.type === "resistor" && <Seg label="저항값" value={(selPart.ohms ?? 470) as Ohms} options={OHM_OPTIONS.filter((o) => o) as Ohms[]} onChange={setOhms} render={ohmLabel} />}
                {lab.power && r.ran && (
                  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line text-caption">
                    <div className="bg-surface-sunken px-2.5 py-1.5">
                      <dt className="text-ink-3">걸린 전압</dt>
                      <dd className="num font-semibold text-ink">{Math.abs(r.partV[selPart.id] ?? 0).toFixed(2)} V</dd>
                    </div>
                    <div className="bg-surface-sunken px-2.5 py-1.5">
                      <dt className="text-ink-3">흐르는 전류</dt>
                      <dd className="num font-semibold text-ink">{fmtI(Math.abs(r.partI[selPart.id] ?? 0))}</dd>
                    </div>
                  </dl>
                )}
                <div className="flex flex-wrap gap-2">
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
                </div>
              </>
            )}
            {sel && !selPart && (
              <>
                <span className="text-body font-semibold">전선 {sel}</span>
                <button onClick={() => removeSel()} className={`${btn.danger} v-press h-8 self-start px-3 text-caption`}>
                  전선 지우기
                </button>
              </>
            )}
          </div>
        </div>

        <div className="rounded-md border border-line bg-surface">
          <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
            <span className="text-body font-bold">진단</span>
            <span className="num text-caption text-ink-3">{issues.length}건</span>
          </div>
          <ul className="flex flex-col">
            {issues.map((i, n) => (
              <li key={i.code + n} className="flex gap-2.5 border-b border-line px-4 py-2.5 last:border-b-0">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${i.level === "danger" ? "bg-danger" : i.level === "warn" ? "bg-warn" : i.level === "ok" ? "bg-ok" : "bg-primary"}`} />
                <span className="text-caption">
                  <span className="block text-body font-semibold text-ink">{i.title}</span>
                  <span className="text-ink-2">{i.why}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-md border border-line bg-surface px-4 py-3 text-caption text-ink-2">
          <p className="font-semibold text-ink">잇는 법</p>
          <p className="mt-1">단자 동그라미에서 끌어 다른 단자에 놓으면 90° 전선으로 이어져요. 잇는 동안에는 지나간 길이 화살표 점선으로 따라오고, 이을 수 있으면 초록 고리, 안 되면 빨강 고리가 떠요.</p>
        </div>
      </aside>
    </div>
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

/* ── 전 vs 후 비교: 바꾸기 직전에 돌던 값과 지금 값을 나란히 ── */
function Compare({ before, now, ghost, onGhost, onPin, fmtI }: { before: Snap | null; now: Snap | null; ghost: boolean; onGhost(): void; onPin(): void; fmtI(a: number): string }) {
  const rows: { name: string; unit: string; a: number | null; b: number | null; fmt(x: number): string }[] = [
    { name: "미는 힘 · 전압", unit: "V", a: before?.batteryV ?? null, b: now?.batteryV ?? null, fmt: (x) => `${x.toFixed(2)} V` },
    { name: "흐르는 양 · 전류", unit: "A", a: before?.batteryI ?? null, b: now?.batteryI ?? null, fmt: fmtI },
    { name: "밝기 · 빛", unit: "%", a: before ? before.bright * 100 : null, b: now ? now.bright * 100 : null, fmt: (x) => `${Math.round(x)} %` },
  ];
  return (
    <section className="mt-4 rounded-md border border-line bg-surface" aria-labelledby="cmp-title">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <h2 id="cmp-title" className="text-body font-bold">
            전 vs 후 비교
          </h2>
          <p className="text-caption text-ink-3">부품을 바꾸기 직전에 돌던 값이 ‘아까’로 남아요. 바꾼 뒤 PB1을 누르면 ‘지금’과 나란히 비교돼요.</p>
        </div>
        <div className="flex gap-1.5">
          <button onClick={onGhost} disabled={!before} aria-pressed={ghost} className={`${ghost ? btn.primary : btn.secondary} v-press h-8 px-3 text-caption disabled:opacity-40`}>
            아까 전선 겹쳐 보기
          </button>
          <button onClick={onPin} className={`${btn.ghost} h-8 px-3 text-caption`}>
            지금 값 기억하기
          </button>
        </div>
      </div>
      <div className="grid gap-px bg-line sm:grid-cols-3">
        {rows.map((row) => {
          const delta = row.a !== null && row.b !== null && row.a > 1e-6 ? ((row.b - row.a) / row.a) * 100 : null;
          return (
            <div key={row.name} className="bg-surface px-4 py-3">
              <p className="text-caption font-semibold text-ink-3">{row.name}</p>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="num text-body text-ink-3">{row.a !== null ? row.fmt(row.a) : "—"}</span>
                <span className="text-ink-3" aria-hidden>
                  →
                </span>
                <span className="num text-title font-semibold text-ink">{row.b !== null ? row.fmt(row.b) : "—"}</span>
              </div>
              <p className={`mt-1 text-caption font-semibold ${delta === null ? "text-ink-3" : Math.abs(delta) < 0.5 ? "text-ink-3" : delta > 0 ? "text-primary" : "text-ink-2"}`}>
                {delta === null ? (before ? "PB1을 누르면 비교돼요" : "아직 ‘아까’ 값이 없어요") : Math.abs(delta) < 0.5 ? "그대로예요" : (
                  <>
                    {delta > 0 ? "▲" : "▼"} <span className="num">{Math.abs(delta).toFixed(0)}%</span> {delta > 0 ? "늘었어요" : "줄었어요"}
                  </>
                )}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

"use client";

import { useSyncExternalStore } from "react";

/**
 * 학습 진행 상황. 로그인 없이 이 브라우저에만 저장한다.
 * 저장이 막힌 브라우저(사생활 보호 창 등)에서도 화면은 그대로 동작하고, 기록만 남지 않는다.
 */
export type Progress = {
  parts: string[]; // 살펴본 부품 id
  builds: number; // 회로 만들기에서 불을 켠 횟수
  diagrams: string[]; // 다 해 본 회로도 id
  dangers: string[]; // 해 본 위험 실수 id
  assembly: boolean; // 5단계에서 사물을 열어 회로 부품을 다 넣고 닫았는지
  checks: string[]; // 실물 제작 전 점검표에서 O로 고른 것
  answers: Record<string, "o" | "x">; // 점검표 O·X
  mistakes: { code: string; title: string; why: string; n: number; at: number }[]; // 실수 노트
  object: string | null; // 고른 사물
  objectRan: boolean; // 고른 사물 회로를 작업판에서 안전하게 켜 봤는지
};

const KEY = "voltaic:progress";
/** 회로 만들기에서 만든 회로 (부품 장바구니가 읽는다) */
export const CIRCUIT_KEY = "voltaic:site:circuit";
const EVENT = "voltaic:progress";
const EMPTY: Progress = { parts: [], builds: 0, diagrams: [], dangers: [], assembly: false, checks: [], answers: {}, mistakes: [], object: null, objectRan: false };

let cache: Progress | null = null;
let cacheRaw: string | null = null;

function read(): Progress {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (cache && raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    cache = raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Progress>) } : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: Progress) {
  const raw = JSON.stringify(next);
  cache = next;
  cacheRaw = raw;
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    /* 저장이 막혀 있어도 이번 화면에서는 반영한다 */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

const add = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

export const progress = {
  seePart: (id: string) => {
    const p = read();
    if (!p.parts.includes(id)) write({ ...p, parts: add(p.parts, id) });
  },
  built: () => {
    const p = read();
    write({ ...p, builds: p.builds + 1 });
  },
  diagramDone: (id: string) => {
    const p = read();
    if (!p.diagrams.includes(id)) write({ ...p, diagrams: add(p.diagrams, id) });
  },
  dangerTried: (id: string) => {
    const p = read();
    if (!p.dangers.includes(id)) write({ ...p, dangers: add(p.dangers, id) });
  },
  assemblyDone: () => {
    const p = read();
    if (!p.assembly) write({ ...p, assembly: true });
  },

  answer: (id: string, v: "o" | "x") => {
    const p = read();
    const answers = { ...p.answers, [id]: v };
    write({ ...p, answers, checks: Object.entries(answers).filter(([, a]) => a === "o").map(([k]) => k) });
  },
  mistake: (m: { code: string; title: string; why: string }) => {
    const p = read();
    const old = p.mistakes.find((x) => x.code === m.code);
    const mistakes = old ? p.mistakes.map((x) => (x.code === m.code ? { ...x, ...m, n: x.n + 1, at: Date.now() } : x)) : [...p.mistakes, { ...m, n: 1, at: Date.now() }];
    write({ ...p, mistakes });
  },
  clearMistakes: () => write({ ...read(), mistakes: [] }),
  setObject: (id: string) => write({ ...read(), object: id }),
  objectRan: () => {
    const p = read();
    if (!p.objectRan) write({ ...p, objectRan: true });
  },
  reset: () => write(EMPTY),
};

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
  opened: boolean; // 4단계에서 고른 제품의 나사를 풀고 커버를 분리했는지
  inserted: boolean; // 4단계에서 회로 부품을 제품 케이스에 다 넣었는지
  assembly: boolean; // 5단계에서 배선을 정리하고 덮개를 닫아 나사를 다 조였는지
  kit: Kit | null; // 4~5단계 제품 분리와 조립 상태 (두 페이지가 함께 쓴다)
  checks: string[]; // 실물 제작 전 점검표에서 O로 고른 것
  answers: Record<string, "o" | "x">; // 점검표 O·X
  mistakes: { code: string; title: string; why: string; n: number; at: number }[]; // 실수 노트
  object: string | null; // 고른 사물
  objectRan: boolean; // 고른 사물이 실제로 동작하는 것을 확인했는지 (5단계 동작 확인)
  wired: boolean; // 4단계 전선 배선하기에서 제품 회로의 전선을 모두 잇고 한 번 동작시켰는지
};

/** 4단계에서 연 제품 안의 상태: 나사, 커버, 넣은 부품, 이은 전선, 배선 정리, 덮개 닫음 */
export type Kit = { obj: string; screws: boolean[]; open: boolean; placed: string[]; wired: string[]; tidy: boolean; closed: boolean; tight: boolean[] };
export const freshKit = (obj: string): Kit => ({ obj, screws: [false, false, false, false], open: false, placed: [], wired: [], tidy: false, closed: false, tight: [false, false, false, false] });

const KEY = "voltaic:progress";
/** 회로 만들기에서 만든 회로 (부품 장바구니가 읽는다) */
export const CIRCUIT_KEY = "voltaic:site:circuit";
const EVENT = "voltaic:progress";
const EMPTY: Progress = { parts: [], builds: 0, diagrams: [], dangers: [], opened: false, inserted: false, assembly: false, kit: null, checks: [], answers: {}, mistakes: [], object: null, objectRan: false, wired: false };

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
  /** 지금 저장된 진행 상태 (렌더 밖에서 읽을 때) */
  get: () => read(),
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
    // 새로 조립을 마치면 점검표는 아무것도 고르지 않은 상태에서 다시 시작한다
    if (!p.assembly) write({ ...p, assembly: true, answers: {}, checks: [] });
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
  setObject: (id: string) => {
    const p = read();
    // 다른 제품을 고르면 분리와 조립을 처음부터 다시 한다
    write(p.object === id ? { ...p, object: id } : { ...p, object: id, objectRan: false, wired: false, answers: {}, checks: [], opened: false, inserted: false, assembly: false, kit: freshKit(id) });
  },
  setKit: (kit: Kit) => {
    const p = read();
    const opened = kit.screws.every(Boolean) && (kit.open || kit.closed);
    write({ ...p, kit, opened: p.opened || opened });
  },
  resetKit: (obj: string) => write({ ...read(), kit: freshKit(obj), opened: false, inserted: false, assembly: false, answers: {}, checks: [] }),
  /** 5단계: 넣은 부품은 그대로 두고 배선 정리, 덮개 닫기, 나사 조이기를 처음부터 다시 한다 */
  redoAssembly: () => {
    const p = read();
    if (!p.kit) return;
    write({ ...p, kit: { ...p.kit, tidy: false, closed: false, open: true, tight: [false, false, false, false] }, assembly: false, answers: {}, checks: [] });
  },
  insertedDone: () => {
    const p = read();
    if (!p.inserted) write({ ...p, inserted: true });
  },
  wiredDone: () => {
    const p = read();
    if (!p.wired) write({ ...p, wired: true });
  },
  objectRan: () => {
    const p = read();
    if (!p.objectRan) write({ ...p, objectRan: true });
  },
  reset: () => write(EMPTY),
};

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { MISSION_ORDER, MISSION_SET_SIZE, SINGLE_MISSION_ORDER } from "@/lib/missions";

interface ProgressState {
  /** 미션 id → 완료 시각 (ISO) */
  completed: Record<string, string>;
  /** 지금 도전 중인 미션 5개 */
  active: string[];
  /** 몇 번째 세트인지 (1부터) */
  round: number;
  complete(id: string): void;
  /** 미션 하나를 아직 안 푼 다른 문제로 바꾼다 */
  swap(id: string): void;
  /** 현재 세트를 다 풀면 다음 5개를 받는다 */
  nextSet(): void;
  /** 견습 메이커가 지금 푸는 미션 하나 */
  single: string;
  /** 다음 미션으로 (다른 문제 바꾸기도 같은 동작) */
  nextSingle(): void;
}

/** 한 개씩 푸는 미션: 지금 것 다음의 안 푼 문제, 다 풀었으면 순서대로 다시 */
function pickSingle(completed: Record<string, string>, current?: string): string {
  const order: readonly string[] = SINGLE_MISSION_ORDER;
  const start = current ? order.indexOf(current) + 1 : 0;
  const rotated = [...order.slice(start), ...order.slice(0, start)].filter((id) => id !== current);
  return rotated.find((id) => !completed[id]) ?? rotated[0];
}

/** 아직 안 푼 문제를 쉬운 순서로, 모자라면 이미 푼 문제로 채운다 */
function pickMissions(completed: Record<string, string>, exclude: Set<string>, count: number): string[] {
  const fresh = MISSION_ORDER.filter((id) => !completed[id] && !exclude.has(id));
  const review = MISSION_ORDER.filter((id) => completed[id] && !exclude.has(id));
  return [...fresh, ...shuffle(review)].slice(0, count);
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      completed: {},
      active: pickMissions({}, new Set(), MISSION_SET_SIZE),
      round: 1,
      single: pickSingle({}),

      complete(id) {
        set((s) => (s.completed[id] ? s : { completed: { ...s.completed, [id]: new Date().toISOString() } }));
      },

      swap(id) {
        const { active, completed } = get();
        // 아직 안 푼 문제 중에서 무작위로 골라 매번 다른 문제가 나오게 한다
        const candidates = MISSION_ORDER.filter((m) => !completed[m] && !active.includes(m));
        const pool = candidates.length > 0 ? candidates : MISSION_ORDER.filter((m) => !active.includes(m));
        if (pool.length === 0) return;
        const next = pool[Math.floor(Math.random() * pool.length)];
        set({ active: active.map((m) => (m === id ? next : m)) });
      },

      nextSet() {
        const { completed, active, round } = get();
        set({ active: pickMissions(completed, new Set(active), MISSION_SET_SIZE), round: round + 1 });
      },

      nextSingle() {
        const { completed, single } = get();
        set({ single: pickSingle(completed, single) });
      },
    }),
    {
      name: "voltaic:progress",
      version: 3,
      storage: createJSONStorage(() => localStorage),
      migrate: (persisted) => {
        const old = persisted as Partial<ProgressState> | undefined;
        const completed = old?.completed ?? {};
        return {
          completed,
          active: old?.active ?? pickMissions(completed, new Set(), MISSION_SET_SIZE),
          round: old?.round ?? 1,
          single: pickSingle(completed),
        } as unknown as ProgressState;
      },
    },
  ),
);

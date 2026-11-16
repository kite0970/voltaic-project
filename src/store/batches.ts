import { useEffect } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LevelId } from "@/lib/levels";

/** 한 번에 보여 주는 문제 수: 단계가 높을수록 많이, 최대 10개 */
export const BATCH_SIZE: Record<LevelId, number> = { sprout: 5, kid: 6, apprentice: 7, maker: 8, engineer: 9, pro: 10 };

interface BatchState {
  /** 묶음 이름(예: "lesson:sprout") → 지금 보여 주는 문제 id들 */
  items: Record<string, string[]>;
  /** 묶음 이름 → 지금까지 만든 묶음 수 (새 문제 번호를 겹치지 않게) */
  rounds: Record<string, number>;
  /** 연습(직접 만들기)에서 지금 고른 문제 */
  activeBuild: string | null;
  /** "다른 문제 더 풀기": make(몇 번째 묶음)로 새 묶음을 만든다 */
  renew(key: string, make: (round: number, previous: string[]) => string[]): void;
  setActiveBuild(id: string | null): void;
}

export const useBatches = create<BatchState>()(
  persist(
    (set, get) => ({
      items: {},
      rounds: {},
      activeBuild: null,
      renew(key, make) {
        const round = (get().rounds[key] ?? 0) + 1;
        set((s) => ({ items: { ...s.items, [key]: make(round, s.items[key] ?? []) }, rounds: { ...s.rounds, [key]: round } }));
      },
      setActiveBuild: (activeBuild) => set({ activeBuild }),
    }),
    {
      name: "voltaic:batches",
      // v1: 수업 묶음은 "다른 문제 더 풀기"를 눌렀을 때만 생긴다 (예전에 저절로 만든 수업 묶음은 지운다)
      version: 1,
      migrate: (old) => {
        const s = old as Partial<BatchState>;
        const items = Object.fromEntries(Object.entries(s.items ?? {}).filter(([k]) => !k.startsWith("lesson:")));
        const rounds = Object.fromEntries(Object.entries(s.rounds ?? {}).filter(([k]) => !k.startsWith("lesson:")));
        return { ...s, items, rounds } as BatchState;
      },
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

/** 지금 묶음. 아직 없으면 첫 묶음을 만들어 저장한다 (만들기 전에도 같은 목록을 그린다) */
export function useBatch(key: string, make: (round: number, previous: string[]) => string[]): string[] {
  const items = useBatches((s) => s.items[key]);
  if (!items) {
    const first = make(1, []);
    queueMicrotask(() => {
      if (!useBatches.getState().items[key]) useBatches.getState().renew(key, () => first);
    });
    return first;
  }
  return items;
}

/** 묶음을 다 풀면 안 푼 문제로 새 묶음을 자동으로 만든다 */
export function useAutoRenew(key: string, ids: string[], done: (id: string) => boolean, make: (round: number, previous: string[]) => string[]) {
  const all = ids.length > 0 && ids.every(done);
  const signature = ids.join(",");
  useEffect(() => {
    // 이미 새 묶음으로 바뀌었으면 다시 만들지 않는다 (효과가 두 번 돌아도 한 번만)
    if (all && useBatches.getState().items[key]?.join(",") === signature) useBatches.getState().renew(key, make);
    // make는 매번 새 함수라 넣지 않는다 (다 풀었을 때 한 번만)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, key, signature]);
}

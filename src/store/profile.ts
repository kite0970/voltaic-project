import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { energyAt, levelAt } from "@/lib/appliances";
import { PLANS, levelPoints } from "@/lib/curriculum";
import { type LevelId, levelSpec } from "@/lib/levels";
import { useEditor } from "./editor";

export interface DisplaySettings {
  /** 캔버스 왼쪽 위 만들기 가이드 */
  guidePanel: boolean;
}

interface ProfileState {
  level: LevelId | null;
  nickname: string;
  /** 끝낸 수업 ("sprout:bulb") → 완료 시각 */
  cleared: Record<string, string>;
  /** 푼 문제 ("lesson:bulb:task0", "mission:first-light") → 시각. 문제 하나마다 전기가 적립된다 */
  solved: Record<string, string>;
  /** 문제별 점수 ("sprout:lesson:bulb:build" → 10). 키 앞부분이 점수가 쌓이는 수준 */
  points: Record<string, number>;
  /** 방금 적립한 전기 (프로필로 날아가는 애니메이션) */
  lastReward: { id: number; wh: number } | null;
  display: DisplaySettings;
  setLevel(level: LevelId): void;
  setNickname(nickname: string): void;
  clearLesson(key: string): void;
  /** 처음 푼 문제면 점수·전기를 적립하고 true. key는 "수준:종류:id" */
  award(key: string, points?: number): boolean;
  setDisplay(patch: Partial<DisplaySettings>): void;
}

export const useProfile = create<ProfileState>()(
  persist(
    (set, get) => ({
      level: null,
      nickname: "",
      cleared: {},
      solved: {},
      points: {},
      lastReward: null,
      display: { guidePanel: true },

      setLevel(level) {
        const { guidePanel, guideLines } = levelSpec(level).defaults;
        set({ level, display: { guidePanel } });
        useEditor.getState().setGuideLines(guideLines);
        // 전문가는 처음부터 실무형 회로도로
        useEditor.getState().setView(level === "pro" ? "schematic" : "build");
      },

      award(key, points = 0) {
        const { solved } = get();
        if (solved[key]) return false;
        const count = Object.keys(solved).length;
        set((s) => ({
          solved: { ...solved, [key]: new Date().toISOString() },
          points: { ...s.points, [key]: points },
          lastReward: { id: Date.now(), wh: energyAt(count + 1) - energyAt(count) },
        }));
        return true;
      },

      setNickname(nickname) {
        set({ nickname: nickname.slice(0, 16) });
      },

      clearLesson(key) {
        set((s) => (s.cleared[key] ? s : { cleared: { ...s.cleared, [key]: new Date().toISOString() } }));
      },

      setDisplay(patch) {
        set((s) => ({ display: { ...s.display, ...patch } }));
      },
    }),
    {
      name: "voltaic:profile",
      version: 3,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ level: s.level, nickname: s.nickname, cleared: s.cleared, solved: s.solved, points: s.points, display: s.display }),
      // 점수 체계가 생기기 전 기록은 전기량에만 쓰고 점수는 0부터
      migrate: (persisted) => ({ solved: {}, ...(persisted as object), points: {} }) as unknown as ProfileState,
    },
  ),
);

/** 지금 수준의 승급 진행 */
export function usePromotion() {
  const level = useProfile((s) => s.level);
  const points = useProfile((s) => (s.level ? levelPoints(s.points, s.level) : 0));
  const plan = level ? PLANS[level] : undefined;
  return { level, points, plan, ready: !!plan && points >= plan.threshold };
}

/** 푼 문제 수로 정해지는 가전 레벨과 모은 전기량 */
export function usePower() {
  const count = useProfile((s) => Object.keys(s.solved).length);
  return { count, level: levelAt(count), wh: energyAt(count) };
}

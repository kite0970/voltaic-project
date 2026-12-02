import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CircuitDoc } from "@/lib/circuit/types";
import type { Post, PostSection } from "@/lib/community";
import type { LevelId } from "@/lib/levels";

/** 서버 연결 전까지 내가 올린 회로·좋아요는 이 기기에만 저장한다 */
interface CommunityState {
  mine: Post[];
  liked: Record<string, true>;
  remixed: Record<string, number>;
  publish(p: { title: string; description: string; section: PostSection; author: string; authorLevel: LevelId; doc: CircuitDoc }): void;
  remove(id: string): void;
  toggleLike(id: string): void;
  countRemix(id: string): void;
}

export const useCommunity = create<CommunityState>()(
  persist(
    (set) => ({
      mine: [],
      liked: {},
      remixed: {},

      publish(p) {
        const post: Post = {
          ...p,
          id: `mine-${Date.now().toString(36)}`,
          doc: structuredClone(p.doc),
          likes: 0,
          remixes: 0,
          createdAt: new Date().toISOString().slice(0, 10),
          mine: true,
        };
        set((s) => ({ mine: [post, ...s.mine] }));
      },

      remove(id) {
        set((s) => ({ mine: s.mine.filter((p) => p.id !== id) }));
      },

      toggleLike(id) {
        set((s) => {
          const liked = { ...s.liked };
          if (liked[id]) delete liked[id];
          else liked[id] = true;
          return { liked };
        });
      },

      countRemix(id) {
        set((s) => ({ remixed: { ...s.remixed, [id]: (s.remixed[id] ?? 0) + 1 } }));
      },
    }),
    { name: "voltaic:community", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

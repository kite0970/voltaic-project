import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CircuitDoc } from "@/lib/circuit/types";
import { lessonById } from "@/lib/lessons";
import { emptyDoc, useEditor } from "./editor";

/** 완성 그림 보기 → 따라 만들기 → 개념 → 실험 → 퀴즈 → 레벨 획득 */
export type Phase = "preview" | "build" | "learn" | "tasks" | "quiz" | "clear";

export const PREVIEW_SECONDS = 4;

export interface Session {
  /** 수업이면 lessonId, 아니면 회로 광장·미션의 따라 만들기 */
  lessonId?: string;
  title: string;
  target: CircuitDoc;
  /** 안내한 단자 말고는 누를 수 없게 막는다 (왕초보) */
  strict: boolean;
  phase: Phase;
  /** learn 단계의 카드 / tasks 단계의 실험 번호 */
  index: number;
}

interface SessionState {
  session: Session | null;
  startLesson(lessonId: string, strict: boolean): void;
  startFollow(title: string, target: CircuitDoc): void;
  /** 완성 그림을 다 보면 빈 회로판에서 따라 만들기 시작 */
  beginBuild(): void;
  goto(phase: Phase, index?: number): void;
  end(): void;
}

export const useSession = create<SessionState>()(
  persist(
    (set, get) => {
      const start = (session: Omit<Session, "phase" | "index">) => {
        useEditor.getState().loadDoc(session.target);
        set({ session: { ...session, phase: "preview", index: 0 } });
      };
      return {
        session: null,

        startLesson(lessonId, strict) {
          const lesson = lessonById(lessonId);
          if (lesson) start({ lessonId, title: lesson.title, target: lesson.target(), strict });
        },

        startFollow(title, target) {
          start({ title, target, strict: false });
        },

        beginBuild() {
          const { session } = get();
          if (!session || session.phase !== "preview") return;
          useEditor.getState().loadDoc(emptyDoc());
          set({ session: { ...session, phase: "build", index: 0 } });
        },

        goto(phase, index = 0) {
          const { session } = get();
          if (session) set({ session: { ...session, phase, index } });
        },

        end() {
          set({ session: null });
          useEditor.getState().setLock(null);
        },
      };
    },
    {
      name: "voltaic:session",
      // 수업 내용이 바뀌면 예전 진행 번호가 맞지 않으므로 이어 하지 않는다
      version: 2,
      migrate: () => ({ session: null }) as unknown as SessionState,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

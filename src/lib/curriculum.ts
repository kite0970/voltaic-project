import type { LevelId } from "./levels";

/**
 * 수준별 점수와 승급 기준.
 * 문제를 풀면 점수가 "그 수준"에 쌓이고(같은 문제는 한 번만), 기준 점수를 넘으면 승급 시험이 열린다.
 * 기준은 핵심 문제(수업·미션·과제)를 거의 다 풀고 연습 문제도 어느 정도 풀어야 닿도록 잡았다.
 */

export const POINTS = {
  lessonBuild: 10,
  lessonTask: 10,
  lessonQuiz: 15,
  practice: 5,
  build: 10,
  mission: 20,
  project: 30,
  fault: 25,
} as const;

export interface Plan {
  /** 승급 시험이 열리는 점수 */
  threshold: number;
  /** 다음 수준 */
  next?: LevelId;
  /** 무엇으로 점수를 모으는지 */
  how: string;
}

export const PLANS: Record<LevelId, Plan> = {
  sprout: { threshold: 230, next: "kid", how: "수업 5개(만들기·실험·퀴즈) + 연습 문제" },
  kid: { threshold: 220, next: "apprentice", how: "따라 만들기 9개 + 연습 문제" },
  apprentice: { threshold: 180, next: "maker", how: "혼자 푸는 미션 8개 + 연습 문제" },
  maker: { threshold: 340, next: "engineer", how: "실무 과제 13개(전기기능사·스마트 도어락) + 연습 문제" },
  engineer: { threshold: 220, next: "pro", how: "고장 찾기 8개 + 연습 문제" },
  pro: { threshold: Infinity, how: "최고 단계" },
};

/** 승급 시험: 그 수준 연습 문제에서 무작위 5문제, 4문제 이상 맞히면 통과 */
export const EXAM = { size: 5, pass: 4 } as const;

export const levelPoints = (points: Record<string, number>, level: LevelId) =>
  Object.entries(points).reduce((sum, [key, p]) => (key.startsWith(`${level}:`) ? sum + p : sum), 0);

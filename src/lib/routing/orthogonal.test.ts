import { describe, expect, it } from "vitest";
import { routeOrthogonal, simplify, type Pt } from "./orthogonal";

const open = { cols: 20, rows: 20, isBlocked: () => false };

function isOrthogonal(path: Pt[]) {
  return path.every((p, i) => i === 0 || p[0] === path[i - 1][0] || p[1] === path[i - 1][1]);
}

describe("routeOrthogonal", () => {
  it("장애물이 없으면 꺾임 1번인 ㄱ자 경로", () => {
    const path = routeOrthogonal(open, [1, 1], [8, 6])!;
    expect(path).toHaveLength(3);
    expect(isOrthogonal(path)).toBe(true);
  });

  it("같은 행이면 직선", () => {
    expect(routeOrthogonal(open, [1, 5], [9, 5])).toEqual([
      [1, 5],
      [9, 5],
    ]);
  });

  it("벽을 돌아서 간다", () => {
    // x=5 세로 벽 (y 0~15), 위쪽 끝에서 돌아가야 함
    const grid = { cols: 20, rows: 20, isBlocked: (x: number, y: number) => x === 5 && y <= 15 };
    const path = routeOrthogonal(grid, [2, 2], [8, 2])!;
    expect(isOrthogonal(path)).toBe(true);
    expect(Math.max(...path.map((p) => p[1]))).toBe(16);
    for (const [x, y] of path) expect(grid.isBlocked(x, y)).toBe(false);
  });

  it("막힌 도착점(부품 단자)에도 도달할 수 있다", () => {
    const grid = { cols: 20, rows: 20, isBlocked: (x: number, y: number) => x >= 10 && x <= 14 && y >= 4 && y <= 6 };
    const path = routeOrthogonal(grid, [2, 5], [10, 5])!;
    expect(path.at(-1)).toEqual([10, 5]);
  });

  it("완전히 갇히면 null", () => {
    const grid = { cols: 10, rows: 10, isBlocked: (x: number) => x === 5 };
    expect(routeOrthogonal(grid, [1, 1], [8, 8])).toBeNull();
  });

  it("simplify는 일직선 중간점을 제거", () => {
    expect(
      simplify([
        [0, 0],
        [1, 0],
        [2, 0],
        [2, 1],
        [2, 2],
      ]),
    ).toEqual([
      [0, 0],
      [2, 0],
      [2, 2],
    ]);
  });
});

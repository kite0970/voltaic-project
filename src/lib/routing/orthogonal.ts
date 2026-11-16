/**
 * 격자 기반 A* 직각(Orthogonal) 배선기.
 * 상태 = (칸, 진행 방향). 방향이 바뀔 때 꺾임 비용을 더해 "직각이면서 꺾임이 적은" 경로를 찾는다.
 */

export type Pt = [number, number];

export interface RouteGrid {
  cols: number;
  rows: number;
  /** 지나갈 수 없는 점 (출발점·도착점은 막혀 있어도 허용) */
  isBlocked(x: number, y: number): boolean;
  /** 점을 지날 때 추가 비용 (다른 배선과 겹침 등) */
  extraCost?(x: number, y: number): number;
}

export const BEND_COST = 4;

const DIRS: Pt[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

/** 꺾이는 점만 남긴 경로. 경로가 없으면 null */
export function routeOrthogonal(grid: RouteGrid, start: Pt, goal: Pt): Pt[] | null {
  const { cols, rows } = grid;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x <= cols && y <= rows;
  if (!inside(...start) || !inside(...goal)) return null;
  if (start[0] === goal[0] && start[1] === goal[1]) return [start];

  const width = cols + 1;
  const stateCount = width * (rows + 1) * 4;
  const g = new Float64Array(stateCount).fill(Infinity);
  const prev = new Int32Array(stateCount).fill(-1);
  const closed = new Uint8Array(stateCount);
  const encode = (x: number, y: number, d: number) => (y * width + x) * 4 + d;
  const h = (x: number, y: number) => Math.abs(x - goal[0]) + Math.abs(y - goal[1]);

  const heap = new MinHeap();
  for (let d = 0; d < 4; d++) {
    const s = encode(start[0], start[1], d);
    g[s] = 0;
    heap.push(s, h(start[0], start[1]));
  }

  while (heap.size > 0) {
    const s = heap.pop();
    if (closed[s]) continue;
    closed[s] = 1;
    const d = s % 4;
    const cell = (s - d) / 4;
    const x = cell % width;
    const y = (cell - x) / width;

    if (x === goal[0] && y === goal[1]) return reconstruct(prev, s, width);

    for (let nd = 0; nd < 4; nd++) {
      // 바로 되돌아가는 방향은 의미가 없다
      if ((nd + 2) % 4 === d && prev[s] !== -1) continue;
      const nx = x + DIRS[nd][0];
      const ny = y + DIRS[nd][1];
      if (!inside(nx, ny)) continue;
      const isGoal = nx === goal[0] && ny === goal[1];
      if (!isGoal && grid.isBlocked(nx, ny)) continue;
      const bend = nd !== d && prev[s] !== -1 ? BEND_COST : 0;
      const cost = g[s] + 1 + bend + (grid.extraCost?.(nx, ny) ?? 0);
      const ns = encode(nx, ny, nd);
      if (cost < g[ns]) {
        g[ns] = cost;
        prev[ns] = s;
        heap.push(ns, cost + h(nx, ny));
      }
    }
  }
  return null;
}

function reconstruct(prev: Int32Array, end: number, width: number): Pt[] {
  const cells: Pt[] = [];
  for (let s = end; s !== -1; s = prev[s]) {
    const cell = (s - (s % 4)) / 4;
    cells.push([cell % width, Math.floor(cell / width)]);
  }
  cells.reverse();
  return simplify(cells);
}

/** 일직선 위의 중간 점을 제거해 꺾이는 점만 남긴다 */
export function simplify(points: Pt[]): Pt[] {
  if (points.length <= 2) return points;
  const out: Pt[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [ax, ay] = out[out.length - 1];
    const [bx, by] = points[i];
    const [cx, cy] = points[i + 1];
    const collinear = (ax === bx && bx === cx) || (ay === by && by === cy);
    if (!collinear) out.push(points[i]);
  }
  out.push(points[points.length - 1]);
  return out;
}

/** 경로를 찾지 못했을 때 쓰는 ㄱ자 경로 */
export function fallbackRoute(start: Pt, goal: Pt): Pt[] {
  return simplify([start, [goal[0], start[1]], goal]);
}

class MinHeap {
  private keys: number[] = [];
  private prios: number[] = [];

  get size() {
    return this.keys.length;
  }

  push(key: number, prio: number) {
    this.keys.push(key);
    this.prios.push(prio);
    let i = this.keys.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.prios[p] <= this.prios[i]) break;
      this.swap(i, p);
      i = p;
    }
  }

  pop(): number {
    const top = this.keys[0];
    const lastKey = this.keys.pop()!;
    const lastPrio = this.prios.pop()!;
    if (this.keys.length > 0) {
      this.keys[0] = lastKey;
      this.prios[0] = lastPrio;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < this.keys.length && this.prios[l] < this.prios[m]) m = l;
        if (r < this.keys.length && this.prios[r] < this.prios[m]) m = r;
        if (m === i) break;
        this.swap(i, m);
        i = m;
      }
    }
    return top;
  }

  private swap(a: number, b: number) {
    [this.keys[a], this.keys[b]] = [this.keys[b], this.keys[a]];
    [this.prios[a], this.prios[b]] = [this.prios[b], this.prios[a]];
  }
}

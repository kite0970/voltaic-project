/**
 * 수정 절점 해석(MNA) 선형 회로 솔버.
 * 노드 0은 접지. 저항과 독립 전압원만 지원하며, 비선형 소자는 상위(simulate.ts)에서
 * 구간 선형 상태를 정해 이 두 가지로 치환한다.
 */

export interface Resistor {
  kind: "R";
  a: number;
  b: number;
  ohms: number;
}

export interface VoltageSource {
  kind: "V";
  /** pos 노드 전위 - neg 노드 전위 = volts */
  pos: number;
  neg: number;
  volts: number;
}

export type Element = Resistor | VoltageSource;

export interface MnaSolution {
  /** 노드 전압 (인덱스 0 = 접지 = 0V) */
  v: number[];
  /** 전압원 순서대로, 외부 회로로 pos 단자에서 흘러나가는 전류 */
  sourceCurrents: number[];
}

/** 떠 있는 노드 때문에 행렬이 특이해지는 것을 막는 최소 컨덕턴스 (SPICE의 GMIN) */
const GMIN = 1e-12;

export function solveMna(nodeCount: number, elements: Element[]): MnaSolution {
  const n = nodeCount - 1;
  const sources = elements.filter((e): e is VoltageSource => e.kind === "V");
  const size = n + sources.length;
  const A = Array.from({ length: size }, () => new Float64Array(size));
  const z = new Float64Array(size);

  // 노드 k(>=1) → 행렬 인덱스 k-1
  const idx = (node: number) => node - 1;

  for (let i = 0; i < n; i++) A[i][i] += GMIN;

  for (const e of elements) {
    if (e.kind !== "R") continue;
    const g = 1 / e.ohms;
    if (e.a > 0) A[idx(e.a)][idx(e.a)] += g;
    if (e.b > 0) A[idx(e.b)][idx(e.b)] += g;
    if (e.a > 0 && e.b > 0) {
      A[idx(e.a)][idx(e.b)] -= g;
      A[idx(e.b)][idx(e.a)] -= g;
    }
  }

  sources.forEach((s, k) => {
    const row = n + k;
    if (s.pos > 0) {
      A[idx(s.pos)][row] += 1;
      A[row][idx(s.pos)] += 1;
    }
    if (s.neg > 0) {
      A[idx(s.neg)][row] -= 1;
      A[row][idx(s.neg)] -= 1;
    }
    z[row] = s.volts;
  });

  const x = gaussianSolve(A, z);
  const v = [0];
  for (let i = 0; i < n; i++) v.push(x[i]);
  // MNA 전류 변수는 pos→neg 방향으로 소스 내부를 흐르는 전류이므로 부호를 뒤집어 "공급 전류"로 만든다
  const sourceCurrents = sources.map((_, k) => -x[n + k]);
  return { v, sourceCurrents };
}

/** 부분 피벗팅 가우스 소거. 부품 수십 개 규모라 밀집 행렬로 충분하다. */
function gaussianSolve(A: Float64Array[], b: Float64Array): Float64Array {
  const n = b.length;
  const M = A.map((row) => Float64Array.from(row));
  const x = Float64Array.from(b);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-18) {
      throw new SingularCircuitError();
    }
    if (pivot !== col) {
      [M[col], M[pivot]] = [M[pivot], M[col]];
      [x[col], x[pivot]] = [x[pivot], x[col]];
    }
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / M[col][col];
      if (f === 0) continue;
      for (let c = col; c < n; c++) M[r][c] -= f * M[col][c];
      x[r] -= f * x[col];
    }
  }

  for (let r = n - 1; r >= 0; r--) {
    let sum = x[r];
    for (let c = r + 1; c < n; c++) sum -= M[r][c] * x[c];
    x[r] = sum / M[r][r];
  }
  return x;
}

/** 전압원끼리 병렬로 직결되는 등 해가 정해지지 않는 회로 */
export class SingularCircuitError extends Error {
  constructor() {
    super("회로 방정식의 해를 구할 수 없습니다 (전압원 직결 등)");
  }
}

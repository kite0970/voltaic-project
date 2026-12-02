import type { Wire } from "./types";

export const terminalKey = (component: string, terminal: string) => `${component}:${terminal}`;

/**
 * 배선을 union-find로 묶어 넷을 계산한다. 넷은 저장하지 않고 항상 여기서 파생한다 (PRD 9.1).
 * 반환값: 단자 키 → 넷 대표 키. 배선에 등장하지 않은 단자는 포함되지 않는다.
 */
export function computeNets(wires: Wire[]): Map<string, string> {
  const parent = new Map<string, string>();

  const find = (k: string): string => {
    let root = k;
    while (parent.get(root) !== root) root = parent.get(root)!;
    // 경로 압축
    let cur = k;
    while (cur !== root) {
      const next = parent.get(cur)!;
      parent.set(cur, root);
      cur = next;
    }
    return root;
  };

  for (const w of wires) {
    const a = terminalKey(w.from.component, w.from.terminal);
    const b = terminalKey(w.to.component, w.to.terminal);
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  }

  const nets = new Map<string, string>();
  for (const k of parent.keys()) nets.set(k, find(k));
  return nets;
}

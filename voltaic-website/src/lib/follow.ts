import { CATALOG } from "./circuit/catalog";
import { computeNets, terminalKey } from "./circuit/nets";
import type { AnyComponent, CircuitDoc, ComponentType, TerminalRef, Wire } from "./circuit/types";
import { describe } from "./coach";

/**
 * 따라 만들기: 완성 회로(target)를 부품 놓기 → 전선 잇기 순서의 단계로 쪼개고,
 * 지금 회로에서 아직 안 된 첫 단계를 알려준다. 부품은 id로, 전선은 연결 여부(같은 넷)로 맞춰 본다.
 */

export type FollowStep = { kind: "place"; component: AnyComponent } | { kind: "wire"; wire: Wire };

export interface FollowState {
  /** 끝낸 단계 수 */
  done: number;
  total: number;
  step?: FollowStep;
  title: string;
  body: string;
  /** 클릭할 단자 (순서대로) */
  terminals: string[];
  /** 지금 이을 전선 (회색 점선) */
  ghostWires: [string, string][];
  palette: ComponentType[];
  complete: boolean;
}

const refKey = (r: TerminalRef) => terminalKey(r.component, r.terminal);

export function followSteps(target: CircuitDoc): FollowStep[] {
  return [
    ...target.components.map((component) => ({ kind: "place" as const, component })),
    ...target.wires.map((wire) => ({ kind: "wire" as const, wire })),
  ];
}

export function follow(target: CircuitDoc, doc: CircuitDoc, pending: TerminalRef | null): FollowState {
  const steps = followSteps(target);
  const nets = computeNets(doc.wires);
  const has = (c: AnyComponent) => doc.components.some((d) => d.id === c.id && d.type === c.type);
  const joined = (w: Wire) => {
    const a = nets.get(refKey(w.from));
    return !!a && a === nets.get(refKey(w.to));
  };
  const isDone = (s: FollowStep) => (s.kind === "place" ? has(s.component) : joined(s.wire));

  const index = steps.findIndex((s) => !isDone(s));
  if (index === -1) {
    return {
      done: steps.length,
      total: steps.length,
      title: "완성!",
      body: "",
      terminals: [],
      ghostWires: [],
      palette: [],
      complete: true,
    };
  }
  const step = steps[index];
  const base = { done: steps.filter(isDone).length, total: steps.length, step, complete: false };

  if (step.kind === "place") {
    const spec = CATALOG[step.component.type];
    return {
      ...base,
      title: `${spec.label} 놓기`,
      body: `아래 버튼(또는 부품 상자의 반짝이는 ‘${spec.label}’)을 누르면 알맞은 자리에 놓여요.`,
      terminals: [],
      ghostWires: [],
      palette: [step.component.type],
    };
  }

  const a = refKey(step.wire.from);
  const b = refKey(step.wire.to);
  const pendingKey = pending ? refKey(pending) : null;
  const started = pendingKey === a || pendingKey === b;
  const other = pendingKey === a ? b : a;
  return {
    ...base,
    title: "전선 잇기",
    body: started ? `좋아요! 이제 ${describe(other)}를 눌러요.` : `${describe(a)} → ${describe(b)} 순서로 눌러 전선을 이어요.`,
    terminals: started ? [other] : [a, b],
    ghostWires: [[a, b]],
    palette: [],
  };
}

"use client";

import type { FCircuit, FIssue, FPart, Term } from "../../design/freeCircuit";

/**
 * 직접 잇는 연결 가이드. 작업판에는 부품만 놓여 있고, 목표 회로의 전선을 하나씩 이으면 단계가 채워진다.
 * 같은 두 단자가 전선으로 이어져 있으면(중간에 다른 전선을 거쳐도) 연결된 것으로 본다.
 */

const termName = (p: FPart | undefined, t: Term) => {
  if (!p) return "";
  if (p.type === "battery") return t === "b" ? "+극" : "-극";
  if (p.type === "servo") return t === "c" ? "신호(SIG) 단자" : t === "b" ? "VCC(+) 단자" : "GND(-) 단자";
  if (p.type === "ammeter" || p.type === "capacitor") return t === "a" ? "+ 단자" : "- 단자";
  if (p.type === "led" || p.type === "buzzer" || p.type === "diode") return t === "a" ? "+ 다리" : "- 다리";
  return t === "a" ? "왼쪽 단자" : "오른쪽 단자";
};

/** 단자끼리 이어진 묶음: 같은 묶음이면 전기적으로 연결되어 있다 */
function nets(c: FCircuit) {
  const up = new Map<string, string>();
  const find = (k: string): string => {
    const u = up.get(k) ?? k;
    if (u === k) return k;
    const r = find(u);
    up.set(k, r);
    return r;
  };
  for (const w of c.wires) up.set(find(`${w.a.p}.${w.a.t}`), find(`${w.b.p}.${w.b.t}`));
  return find;
}

export function guideState(target: FCircuit, c: FCircuit) {
  const ready = target.parts.every((tp) => c.parts.some((p) => p.id === tp.id));
  const find = nets(c);
  const done = target.wires.map((w) => find(`${w.a.p}.${w.a.t}`) === find(`${w.b.p}.${w.b.t}`));
  return { ready, done, left: done.filter((d) => !d).length };
}

export function WireGuide({ target, circuit, power, top, onReset, onBoard = false, labels, finish }: { target: FCircuit; circuit: FCircuit; power: boolean; top: FIssue; onReset(): void; onBoard?: boolean; labels?: string[]; finish?: string }) {
  const g = guideState(target, circuit);
  if (!g.ready) return null;
  const part = (id: string) => circuit.parts.find((p) => p.id === id);
  const next = g.done.findIndex((d) => !d);
  const danger = power && top.level === "danger";
  const status = danger
    ? { tone: "danger", title: "과전류가 감지되었습니다", body: `${top.title} ${top.why}` }
    : g.left === 0 && power && top.level === "ok"
      ? { tone: "ok", title: "연결 완료", body: "전류가 한 바퀴 돌아 회로가 정상 동작합니다." }
      : g.left === 0
        ? { tone: "ok", title: "모든 전선이 연결되었습니다", body: power ? `${top.title} ${top.why}` : (finish ?? "PB1 실행 버튼을 눌러 전원을 투입하고, 스위치를 닫아 전류를 확인하십시오.") }
        : { tone: "info", title: `미연결 ${g.left}곳`, body: "아래 순서대로 단자를 눌러 전선을 연결하십시오. 단자 하나를 누른 뒤 이어질 단자를 누르면 전선이 생깁니다." };
  const toneCls = status.tone === "danger" ? "border-danger bg-danger-soft" : status.tone === "ok" ? "border-ok bg-ok-soft" : "border-line-strong bg-surface";
  // 작업판 위에 얹는 작은 가이드: 지금 할 연결을 크게, 나머지는 한 줄씩. 작업판을 보면서 바로 따라 한다
  if (onBoard)
    return (
      <section aria-label="연결 가이드" className="w-[min(380px,46vw)] rounded-md border-2 border-ink bg-surface/95 shadow-panel">
        <div className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${toneCls}`} role="status">
          <p className="text-caption font-bold">{status.title}</p>
          <button type="button" onClick={onReset} className="h-7 shrink-0 rounded-sm border border-line-strong bg-surface px-2 text-[12px] font-bold hover:border-ink">
            초기화
          </button>
        </div>
        {(status.tone !== "info" || next < 0) && <p className="border-b border-line px-3 py-1.5 text-[12px] text-ink-2">{status.body}</p>}
        <ol className="flex flex-col gap-1 p-2">
          {target.wires.map((w, i) => {
            const ok = g.done[i];
            const cur = i === next;
            return (
              <li key={w.id} className={`flex items-start gap-2 rounded-sm px-2 py-1 ${cur ? "bg-accent-soft ring-1 ring-ink" : ""}`}>
                <span className={`num mt-px shrink-0 rounded-sm px-1.5 text-[11px] font-bold ${ok ? "bg-ink text-surface" : cur ? "bg-accent text-ink ring-1 ring-ink" : "bg-surface-sunken text-ink-3 ring-1 ring-line"}`}>{String(i + 1).padStart(2, "0")}</span>
                <span className={`min-w-0 flex-1 leading-5 ${cur ? "text-body font-bold text-ink" : ok ? "text-[12px] text-ink-3 line-through" : "text-[12px] text-ink-3"}`}>
                  {labels?.[i] ?? `${w.a.p} ${termName(part(w.a.p), w.a.t)}에서 ${w.b.p} ${termName(part(w.b.p), w.b.t)}까지`}
                  {labels?.[i] && cur && (
                    <span className="mt-0.5 block text-[12px] font-semibold text-ink-2">
                      {w.a.p} {termName(part(w.a.p), w.a.t)} → {w.b.p} {termName(part(w.b.p), w.b.t)}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    );
  return (
    <section aria-label="연결 가이드" className="mb-3 rounded-md border border-line bg-surface">
      <div className={`flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3 ${toneCls}`} role="status">
        <div className="min-w-0">
          <p className="text-body font-bold">{status.title}</p>
          <p className="mt-0.5 text-caption text-ink-2">{status.body}</p>
        </div>
        <button type="button" onClick={onReset} className="h-9 shrink-0 rounded-sm border border-line-strong bg-surface px-3 text-caption font-bold hover:border-ink">
          초기화
        </button>
      </div>
      <ol className="grid gap-1.5 p-3 sm:grid-cols-2">
        {target.wires.map((w, i) => {
          const ok = g.done[i];
          const cur = i === next;
          return (
            <li key={w.id} className={`flex items-start gap-2 rounded-sm border px-2.5 py-2 text-caption ${cur ? "border-ink bg-accent-soft" : ok ? "border-line bg-surface" : "border-line bg-surface text-ink-3"}`}>
              <span className={`num mt-px shrink-0 rounded-sm px-1.5 text-[12px] font-bold ${ok ? "bg-ink text-surface" : cur ? "bg-accent text-ink ring-1 ring-ink" : "bg-surface-sunken text-ink-3 ring-1 ring-line"}`}>{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1">
                <span className={`block font-semibold ${ok || cur ? "text-ink" : ""}`}>
                  {w.a.p} {termName(part(w.a.p), w.a.t)}에서 {w.b.p} {termName(part(w.b.p), w.b.t)}까지 전선을 연결하십시오.
                </span>
              </span>
              <span className={`shrink-0 font-bold ${ok ? "text-ok-ink" : "text-ink-3"}`}>{ok ? "연결됨" : "미연결"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

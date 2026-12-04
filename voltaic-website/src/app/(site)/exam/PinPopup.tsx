"use client";

import { useEffect } from "react";
import { btn } from "../../design/kit";
import { ROLE, type Socket } from "./pins";

/** 소켓을 위에서 본 그림: 핀이 원을 따라 시계 방향으로 놓인다 */
function SocketFace({ s }: { s: Socket }) {
  const R = 92;
  return (
    <svg viewBox="-130 -130 260 260" className="h-auto w-full max-w-[300px]" role="img" aria-label={`${s.code} ${s.pins}핀 소켓`}>
      <circle r={118} fill="#f4f4f2" stroke="#11111059" strokeWidth={2} />
      <rect x={-12} y={-128} width={24} height={14} rx={3} fill="#a7b8d0" />
      <text y={6} textAnchor="middle" fontSize={20} fontWeight={800} fill="#111110">
        {s.code}
      </text>
      <text y={26} textAnchor="middle" fontSize={11} fill="#66758c">
        {s.pins}핀
      </text>
      {Array.from({ length: s.pins }, (_, i) => {
        const n = i + 1;
        const ang = (-90 + (360 / s.pins) * (i + 0.5)) * (Math.PI / 180);
        const x = Math.cos(ang) * R;
        const y = Math.sin(ang) * R;
        const m = s.map[n];
        const c = m ? ROLE[m.role].color : "#d2dcea";
        return (
          <g key={n}>
            <circle cx={x} cy={y} r={15} fill={m ? c : "#fff"} stroke={c} strokeWidth={2} />
            <text x={x} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={800} fill={m ? "#fff" : "#a3aebd"}>
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function PinPopup({ s, onClose }: { s: Socket; onClose(): void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const rows = Object.entries(s.map)
    .map(([n, m]) => ({ n: Number(n), ...m }))
    .sort((a, b) => a.n - b.n);
  return (
    <div role="dialog" aria-modal="true" aria-label={`${s.name} 핀 번호`} className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={onClose}>
      <div className="max-h-[88vh] w-full max-w-[760px] overflow-y-auto rounded-md bg-surface shadow-panel" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <div>
            <p className="text-caption font-semibold text-ink-3">
              {s.pins}핀 소켓 / {s.code}
            </p>
            <p className="text-title font-bold">{s.name}</p>
          </div>
          <button onClick={onClose} className={btn.ghost}>
            닫기 Esc
          </button>
        </div>
        <div className="grid gap-5 p-5 md:grid-cols-[300px_1fr]">
          <div className="flex flex-col items-center gap-3">
            <SocketFace s={s} />
            <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-caption text-ink-2">
              {[...new Set(rows.map((r) => r.role))].map((r) => (
                <li key={r} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: ROLE[r].color }} />
                  {ROLE[r].name}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <table className="w-full text-left text-body">
              <thead>
                <tr className="border-b border-line text-caption text-ink-3">
                  <th className="py-1.5 pr-3 font-semibold">핀</th>
                  <th className="py-1.5 pr-3 font-semibold">무엇</th>
                  <th className="py-1.5 font-semibold">종류</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.n} className="border-b border-line last:border-b-0">
                    <td className="num py-1.5 pr-3 font-bold">{r.n}</td>
                    <td className="py-1.5 pr-3">{r.text}</td>
                    <td className="py-1.5 text-caption" style={{ color: ROLE[r.role].color }}>
                      {ROLE[r.role].name}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 rounded-sm border-l-4 border-primary bg-primary-soft px-3 py-2 text-body text-ink">{s.rule}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

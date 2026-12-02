"use client";

import { ratingUse, runtimeHours } from "@/lib/bom";
import { CATALOG } from "@/lib/circuit/catalog";
import type { SimulationResult } from "@/lib/circuit/simulate";
import { fmtI, fmtOhm, fmtV, fmtW } from "@/lib/format";
import { useEditor } from "@/store/editor";

/** 전문가용 하단 계측 패널: 전원 요약, 부품별 실측값과 정격 사용률, 진단 목록 */
export function InstrumentPanel({ result }: { result: SimulationResult }) {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  const select = useEditor((s) => s.select);
  const { summary, diagnostics } = result;
  const battery = doc.components.find((c) => c.type === "battery");
  const load = battery ? ratingUse(battery, result.components[battery.id]) : null;
  const hours = runtimeHours(doc, result);
  const issues = diagnostics.filter((d) => d.code !== "unconnected" || doc.wires.length > 0);

  return (
    <div className="relative z-10 shrink-0 px-5 pb-4 pt-1">
      <footer className="flex h-44 items-stretch gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_8px_30px_rgba(15,23,42,0.14)]">
        <div className="grid w-64 shrink-0 grid-cols-2 gap-1.5">
          <Cell label="공급 전압" value={fmtV(summary.voltage)} />
          <Cell label="총 전류" value={fmtI(summary.current)} />
          <Cell label="총 전력" value={fmtW(summary.power)} />
          <Cell label="등가 저항" value={fmtOhm(summary.resistance)} />
          <Cell label="전원 부하" value={load ? `${Math.round(load.ratio * 100)}% / ${load.limit}` : "—"} warn={!!load && load.ratio > 1} />
          <Cell label="예상 지속" value={hours ? fmtHours(hours) : "—"} />
        </div>

        <div className="min-w-0 flex-1 overflow-y-auto rounded-xl border border-slate-100">
          <table className="w-full border-collapse font-mono text-[11px]">
            <thead className="sticky top-0 bg-slate-50 text-left font-sans text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-2 py-1.5">Ref</th>
                <th className="px-2 py-1.5">부품</th>
                <th className="px-2 py-1.5 text-right">V</th>
                <th className="px-2 py-1.5 text-right">I</th>
                <th className="px-2 py-1.5 text-right">P</th>
                <th className="w-36 px-2 py-1.5">정격 사용률</th>
              </tr>
            </thead>
            <tbody>
              {doc.components.map((c) => {
                const r = result.components[c.id];
                const use = ratingUse(c, r);
                const selected = selection?.kind === "component" && selection.id === c.id;
                return (
                  <tr
                    key={c.id}
                    onClick={() => select({ kind: "component", id: c.id })}
                    className={`cursor-pointer border-t border-slate-100 ${selected ? "bg-[#1E3A8A]/5" : "hover:bg-slate-50"}`}
                  >
                    <td className="px-2 py-1 font-bold text-[#0F172A]">{c.id}</td>
                    <td className="px-2 py-1 font-sans text-slate-600">{CATALOG[c.type].label}</td>
                    <td className="px-2 py-1 text-right">{r ? fmtV(Math.abs(r.voltage)) : "—"}</td>
                    <td className="px-2 py-1 text-right">{r ? fmtI(Math.abs(r.current)) : "—"}</td>
                    <td className="px-2 py-1 text-right">{r ? fmtW(Math.abs(r.power)) : "—"}</td>
                    <td className="px-2 py-1">{use && <UsageBar ratio={use.ratio} limit={use.limit} />}</td>
                  </tr>
                );
              })}
              {doc.components.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-2 py-6 text-center font-sans text-slate-400">
                    부품을 놓으면 실측값이 표시됩니다
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex w-72 shrink-0 flex-col overflow-y-auto rounded-xl border border-slate-100 p-2">
          <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            진단 {issues.length > 0 && `(${issues.length})`}
          </span>
          {issues.length === 0 ? (
            <span className="text-[11px] font-semibold text-emerald-700">이상 없음</span>
          ) : (
            <ul className="flex flex-col gap-1">
              {issues.map((d, i) => (
                <li key={i} className="flex gap-1.5 text-[11px] leading-snug text-slate-700">
                  <span
                    className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${d.level === "error" ? "bg-red-500" : d.level === "warning" ? "bg-amber-500" : "bg-slate-400"}`}
                  />
                  {d.message.replace(/^(⚠️ 주의|❌ 오류): /, "").replace(/^[\p{Emoji_Presentation}\s]+/u, "")}
                </li>
              ))}
            </ul>
          )}
        </div>
      </footer>
    </div>
  );
}

function Cell({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`rounded-lg px-2.5 py-1.5 ${warn ? "bg-red-50" : "bg-slate-50"}`}>
      <div className="text-[10px] font-bold text-slate-400">{label}</div>
      <div className={`truncate font-mono text-sm font-bold ${warn ? "text-red-700" : "text-[#0F172A]"}`}>{value}</div>
    </div>
  );
}

function UsageBar({ ratio, limit }: { ratio: number; limit: string }) {
  const pct = Math.round(ratio * 100);
  const color = ratio > 1 ? "bg-red-500" : ratio > 0.75 ? "bg-amber-500" : "bg-[#1E3A8A]";
  return (
    <div className="flex items-center gap-1.5" title={`정격 ${limit} 대비 ${pct}%`}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <span className={`w-10 text-right ${ratio > 1 ? "font-bold text-red-600" : "text-slate-500"}`}>{pct}%</span>
    </div>
  );
}

function fmtHours(h: number) {
  if (h >= 48) return `${(h / 24).toFixed(1)}일`;
  if (h >= 1) return `${h.toFixed(1)}시간`;
  return `${Math.round(h * 60)}분`;
}

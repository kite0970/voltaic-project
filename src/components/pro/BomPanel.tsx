"use client";

import { bomCsv, bomTotal, buildBom, ledResistorAdvice } from "@/lib/bom";
import type { SimulationResult } from "@/lib/circuit/simulate";
import { fmtI, fmtOhm } from "@/lib/format";
import { useEditor } from "@/store/editor";

/** 부품 구매 목록(BOM)과 LED 저항 자동 계산 */
export function BomPanel({ result }: { result: SimulationResult }) {
  const doc = useEditor((s) => s.doc);
  const { setProps, toast } = useEditor.getState();
  const rows = buildBom(doc, result);
  const advice = ledResistorAdvice(doc, result);
  const fixes = advice.filter((a) => a.actual !== a.suggested && !a.ok);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(bomCsv(rows).replace(/,/g, "\t"));
      toast("BOM을 복사했어요 (스프레드시트에 붙여넣기)");
    } catch {
      toast("복사하지 못했어요");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <section>
        <div className="mb-1.5 flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">LED 전류 제한 저항</h3>
          {fixes.length > 1 && (
            <button
              onClick={() => {
                useEditor.getState().checkpoint();
                for (const f of fixes) setProps(f.resistorId, { resistance: f.suggested }, false);
              }}
              className="text-[11px] font-bold text-[#1E3A8A]"
            >
              모두 권장값 적용
            </button>
          )}
        </div>
        {advice.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">LED 바로 앞에 직렬 저항이 있으면 권장값을 계산해요.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {advice.map((a) => (
              <li
                key={a.ledId}
                className={`rounded-xl border px-3 py-2 text-[11px] ${a.ok ? "border-slate-200" : "border-amber-300 bg-amber-50"}`}
              >
                <div className="flex items-center justify-between font-mono font-bold text-[#0F172A]">
                  <span>
                    {a.ledId} · {a.resistorId} {fmtOhm(a.actual)}
                  </span>
                  <span className={a.ok ? "text-emerald-600" : "text-amber-700"}>{fmtI(a.current)}</span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-slate-500">
                  <span>권장 {fmtOhm(a.suggested)} (15mA 목표, E12)</span>
                  {a.actual !== a.suggested && (
                    <button onClick={() => setProps(a.resistorId, { resistance: a.suggested })} className="font-bold text-[#1E3A8A]">
                      적용
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-1.5 flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">BOM · 부품 목록</h3>
          <span className="text-[11px] text-slate-400">{rows.reduce((n, r) => n + (r.key === "wire" ? 0 : r.qty), 0)}개 부품</span>
        </div>
        {rows.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">부품을 놓으면 목록이 만들어져요.</p>
        ) : (
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-400">
                <th className="py-1 font-bold">품목 / 규격</th>
                <th className="py-1 text-right font-bold">수량</th>
                <th className="py-1 text-right font-bold">금액</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-b border-slate-100 align-top">
                  <td className="py-1.5 pr-2">
                    <span className="block font-bold text-[#0F172A]">{r.item}</span>
                    <span className="block text-slate-500">{r.spec}</span>
                    {r.refs.length > 0 && <span className="block font-mono text-[10px] text-slate-400">{r.refs.join(", ")}</span>}
                    {r.note && <span className="block font-semibold text-amber-700">{r.note}</span>}
                  </td>
                  <td className="py-1.5 text-right font-mono font-bold text-[#0F172A]">{r.qty}</td>
                  <td className="py-1.5 pl-2 text-right font-mono text-slate-600">{(r.unitPrice * r.qty).toLocaleString("ko-KR")}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-bold text-[#0F172A]">
                <td className="py-1.5">합계 (참고 단가, 추정)</td>
                <td />
                <td className="py-1.5 text-right font-mono">₩{bomTotal(rows).toLocaleString("ko-KR")}</td>
              </tr>
            </tfoot>
          </table>
        )}
        {rows.length > 0 && (
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => downloadCsv(bomCsv(rows))}
              className="flex-1 rounded-xl bg-[#1E3A8A] py-2 text-xs font-bold text-white hover:bg-[#0F172A]"
            >
              CSV 내려받기
            </button>
            <button
              onClick={copy}
              className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:border-slate-400"
            >
              복사
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export function downloadCsv(csv: string) {
  // 엑셀이 한글을 깨지 않게 BOM 문자를 붙인다
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "voltaic-bom.csv";
  a.click();
  URL.revokeObjectURL(url);
}

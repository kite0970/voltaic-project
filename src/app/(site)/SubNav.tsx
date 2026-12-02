"use client";

import { useEffect, useState } from "react";

/** 한 페이지 안의 구역 탭. 누르면 그 구역으로 내려가고, 내리면 지금 구역에 밑줄이 따라온다. */
export function SubNav({ tabs }: { tabs: { id: string; label: string }[] }) {
  const [cur, setCur] = useState(tabs[0].id);
  useEffect(() => {
    const els = tabs.map((t) => document.getElementById(t.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setCur(vis.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [tabs]);
  return (
    <nav aria-label="이 페이지 구역" className="sticky top-16 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <ul className="mx-auto flex h-12 max-w-[1440px] items-stretch gap-1 overflow-x-auto px-4 sm:px-6">
        {tabs.map((t, i) => (
          <li key={t.id} className="flex">
            <a
              href={`#${t.id}`}
              aria-current={cur === t.id ? "location" : undefined}
              className={`flex items-center gap-2 border-b-[3px] px-3 text-body font-semibold transition-colors ${cur === t.id ? "border-primary text-primary" : "border-transparent text-ink-2 hover:text-primary"}`}
            >
              <span className={`num flex h-5 w-5 items-center justify-center rounded-sm text-[11px] font-bold ${cur === t.id ? "bg-primary text-primary-ink" : "bg-surface-sunken text-ink-3 ring-1 ring-line"}`}>{i + 1}</span>
              {t.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** 구역: 번갈아 바탕색을 바꾸고 굵은 선으로 나눠, 내리면서도 어느 구역인지 바로 보이게 */
export function SubSection({ id, no, title, note, children }: { id: string; no?: number; title: string; note: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-[112px] border-b-2 border-line-strong odd:bg-paper even:bg-surface">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-start gap-4">
          {no !== undefined && <span className="num flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-ink text-[18px] font-extrabold text-white">{String(no).padStart(2, "0")}</span>}
          <div>
            <h2 className="text-[26px] font-extrabold tracking-[-0.02em]">{title}</h2>
            <p className="mt-1 max-w-[760px] text-body text-ink-2">{note}</p>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}

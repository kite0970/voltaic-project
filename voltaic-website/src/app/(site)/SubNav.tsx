"use client";

import { WireBand } from "./WireBand";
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
      <ul className="mx-auto flex h-12 max-w-[1440px] items-stretch gap-1 overflow-x-auto px-(--page-edge)">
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

/** 구역: Volume. 1 spec-section 구성. 위에 전선 띠, 번호 칩과 제목, 설명, 넉넉한 간격 뒤에 내용 */
export function SubSection({ id, no, title, note, spec, children }: { id: string; no?: number; title: string; note: string; spec?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-[112px] bg-surface bg-[image:var(--raster-tone)]">
      <WireBand bus={no ?? 0} />
      <div className="mx-auto max-w-[1440px] px-(--page-edge) pb-(--section-pad-y)">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
          <div className="flex items-center gap-4">
            {no !== undefined && <span className="v1-chip">{String(no).padStart(2, "0")}</span>}
            <h2 className="text-display font-bold">{title}</h2>
          </div>
          {spec && <span className="num pt-1 text-[12px] text-ink-3">{spec}</span>}
        </div>
        <p className="mt-(--gap-head-body) max-w-[640px] text-lead text-ink-2">{note}</p>
        <div className="mt-(--gap-body-content)">{children}</div>
      </div>
    </section>
  );
}

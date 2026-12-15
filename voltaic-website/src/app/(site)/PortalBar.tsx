"use client";

import Link from "next/link";
import { PORTALS } from "@/lib/asset";

/**
 * 통합 사이트 전환 바: Volume. 1(학습·실전) ↔ 2D 랩·21개 미션 ↔ VR 실험실.
 * non-sticky로 배치해 기존 SiteHeader(sticky top-0)와 모바일 드로어 좌표를 건드리지 않는다.
 */
export function PortalBar() {
  return (
    <nav aria-label="Volume. 1 통합 사이트 이동" className="w-full border-b border-[#f4f4f224] bg-ink text-white">
      <div className="flex min-h-9 w-full flex-wrap items-center gap-x-3 gap-y-1 px-(--section-pad-x) py-1 text-[12px]">
        <span className="num hidden items-center gap-1.5 font-bold tracking-tight text-[#f4f4f2b3] sm:inline-flex">
          <span className="inline-block h-2 w-2 rounded-full bg-accent" aria-hidden />
          Volume. 1
        </span>
        <span className="hidden h-3.5 w-px bg-[#f4f4f22e] sm:inline-block" aria-hidden />
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={PORTALS.main.href}
            aria-current="page"
            title={PORTALS.main.desc}
            className="inline-flex h-6 items-center gap-1.5 rounded-[3px] bg-accent px-2.5 font-bold text-ink"
          >
            <span className="num text-[10px]">01</span>
            {PORTALS.main.short}
          </Link>
          <a
            href={PORTALS.lab.href}
            title={PORTALS.lab.desc}
            className="inline-flex h-6 items-center gap-1.5 rounded-[3px] border border-[#f4f4f22e] px-2.5 font-semibold text-[#f4f4f2dd] transition hover:border-accent hover:text-accent"
          >
            <span className="num text-[10px] text-accent">02</span>
            {PORTALS.lab.label}
          </a>
          <a
            href={PORTALS.lab3d.href}
            title={PORTALS.lab3d.desc}
            className="hidden h-6 items-center gap-1.5 rounded-[3px] border border-[#f4f4f224] px-2 font-medium text-[#f4f4f2b3] transition hover:border-accent hover:text-accent md:inline-flex"
          >
            {PORTALS.lab3d.label}
          </a>
          <a
            href={PORTALS.vr.href}
            title={PORTALS.vr.desc}
            className="inline-flex h-6 items-center gap-1.5 rounded-[3px] border border-[#f4f4f22e] px-2.5 font-semibold text-[#f4f4f2dd] transition hover:border-accent hover:text-accent"
          >
            <span className="num text-[10px] text-accent">VR</span>
            {PORTALS.vr.label}
          </a>
        </div>
      </div>
    </nav>
  );
}

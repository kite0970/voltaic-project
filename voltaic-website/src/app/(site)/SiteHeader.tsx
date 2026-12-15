"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PORTALS } from "@/lib/asset";
import { SoundToggle } from "../design/kit";
import { BrandLogo } from "./BrandLogo";
import { useEffect, useState } from "react";
import { EXTRA, STEPS, isDone } from "./flow";
import { useProgress } from "./progress";

/** 메뉴는 배우는 순서대로 놓고, 메뉴마다 무엇을 하는 곳인지 한 줄로 같이 보여 준다 */
export const MENU = [...STEPS.map((s) => ({ href: s.href, label: s.label, desc: s.desc, no: s.no as number | null })), { ...EXTRA, no: null }];

export function SiteHeader() {
  const path = usePathname();
  const p = useProgress();
  const active = (href: string) => path === href || path.startsWith(href + "/");
  const [compact, setCompact] = useState(false);
  const [drawer, setDrawer] = useState(false);
  // 내려가면 로고를 vol.1로 줄인다 (Volume. 1 Compact Mark)
  useEffect(() => {
    const on = () => setCompact(window.scrollY > 120);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setDrawer(false), [path]);
  return (
    <header className={`v1-ground sticky top-0 z-40 h-(--header-h) w-full border-b border-line ${compact ? "v1-compact" : ""}`}>
      <div className="flex h-full w-full items-center gap-5 px-(--section-pad-x)">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Volume. 1 처음 화면">
          <BrandLogo />
        </Link>
        {/* 디자인 시스템 상단 메뉴(.header-nav / .nav-link): 번호 + 오늘 학습할 카테고리, 지금 메뉴는 연한 레몬 상자 */}
        <nav aria-label="학습 카테고리" className="v1-header-nav flex h-full min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
          {(["학습", "실전"] as const).map((g, gi) => (
            <div key={g} role="group" aria-label={`${g} 구간`} className={`flex h-full shrink-0 items-center gap-1 ${gi ? "ml-2 border-l border-line pl-3" : ""}`}>
              <span className={`nav-group ${STEPS.some((st) => st.group === g && active(st.href)) ? "is-on" : ""}`}>{g}</span>
              {STEPS.filter((st) => st.group === g).map((st) => (
                <Link key={st.href} href={st.href} className="v1-nav-link" aria-current={active(st.href) ? "page" : undefined} title={st.desc}>
                  <span className="nav-idx">{String(st.no).padStart(2, "0")}</span>
                  {st.label}
                  {isDone(st, p) && (
                    <svg className="nav-done" viewBox="0 0 10 10" width="10" height="10" aria-label="완료">
                      <path d="M1.5 5.2 L4 7.6 L8.5 2.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                  )}
                </Link>
              ))}
            </div>
          ))}
          <span className="mx-2 h-6 w-px shrink-0 bg-line" aria-hidden />
          <Link href={EXTRA.href} className="v1-nav-link" aria-current={active(EXTRA.href) ? "page" : undefined} title={EXTRA.desc}>
            <span className="nav-idx">심화</span>
            {EXTRA.label}
          </Link>
        </nav>
        <span className="flex-1 v1-drawer-btn" aria-hidden />
        <div className="flex shrink-0 items-center gap-2">
          <button onClick={() => setDrawer((d) => !d)} aria-expanded={drawer} aria-controls="v1-drawer" className={`v1-drawer-btn h-9 items-center gap-1.5 rounded-sm border px-3 text-caption font-bold ${drawer ? "border-ink bg-accent" : "border-line-strong bg-surface"}`}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              <path d="M1 3h12M1 7h12M1 11h12" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            목차
          </button>
          <span className="hidden sm:block">
            <SoundToggle iconOnly />
          </span>
          <Link
            href="/me"
            aria-current={active("/me") ? "page" : undefined}
            className={`hidden h-9 items-center rounded-sm px-3.5 text-caption font-semibold transition sm:inline-flex ${
              active("/me") ? "bg-primary-strong text-primary-ink" : "bg-primary text-primary-ink hover:bg-primary-strong"
            }`}
          >
            내 기록 보기
          </Link>
        </div>
      </div>
      {drawer && (
        <nav id="v1-drawer" aria-label="모바일 목차" className="v1-drawer fixed inset-x-0 top-(--header-h) z-39 grid grid-cols-2 gap-2 border-b border-line-strong bg-surface px-(--section-pad-x) pb-4 pt-3 shadow-[0_8px_24px_#11111014]">
          {[...STEPS.map((st) => ({ href: st.href, label: st.label, no: String(st.no).padStart(2, "0"), state: active(st.href) ? "active" : isDone(st, p) ? "done" : "open" })), { href: EXTRA.href, label: EXTRA.label, no: "심화", state: active(EXTRA.href) ? "active" : "open" }, { href: "/me", label: "내 기록 보기", no: "ME", state: active("/me") ? "active" : "open" }].map((m) => (
            <Link key={m.href} href={m.href} className="v1-hstep rounded-sm border border-line px-3 py-2" data-state={m.state} aria-current={m.state === "active" ? "page" : undefined}>
              <span className="v1-step-circle text-[10px]">{m.no}</span>
              <span className="v1-step-title">{m.label}</span>
            </Link>
          ))}
          <a href={PORTALS.lab.href} className="v1-hstep rounded-sm border border-ink bg-accent-soft px-3 py-2" data-state="open">
            <span className="v1-step-circle text-[10px]">2D</span>
            <span className="v1-step-title">{PORTALS.lab.label}</span>
          </a>
          <a href={PORTALS.vr.href} className="v1-hstep rounded-sm border border-line-strong bg-surface-sunken px-3 py-2" data-state="open">
            <span className="v1-step-circle text-[10px]">VR</span>
            <span className="v1-step-title">{PORTALS.vr.label}</span>
          </a>
        </nav>
      )}
    </header>
  );
}

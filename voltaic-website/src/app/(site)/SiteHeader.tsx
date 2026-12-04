"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SoundToggle } from "../design/kit";
import { BrandLogo } from "./BrandLogo";
import { Fragment } from "react";
import { EXTRA, STEPS, isDone } from "./flow";
import { useProgress } from "./progress";

/** 메뉴는 배우는 순서대로 놓고, 메뉴마다 무엇을 하는 곳인지 한 줄로 같이 보여 준다 */
export const MENU = [...STEPS.map((s) => ({ href: s.href, label: s.label, desc: s.desc, no: s.no as number | null })), { ...EXTRA, no: null }];

export function SiteHeader() {
  const path = usePathname();
  const p = useProgress();
  const active = (href: string) => path === href || path.startsWith(href + "/");
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-5 px-(--page-edge)">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Volume. 1 처음 화면">
          <BrandLogo />
        </Link>
        <nav aria-label="주요 메뉴" className="flex h-full min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none]">
          {STEPS.map((st, i) => {
            const state = active(st.href) ? "active" : isDone(st, p) ? "done" : "open";
            return (
              <Fragment key={st.href}>
                {i > 0 && <span className="v1-htrace" data-state={isDone(STEPS[i - 1], p) ? "done" : active(STEPS[i - 1].href) ? "active" : "open"} aria-hidden />}
                <Link href={st.href} className="v1-hstep" data-state={state} aria-current={state === "active" ? "page" : undefined}>
                  <span className="v1-step-circle">{String(st.no).padStart(2, "0")}</span>
                  <span className="flex flex-col">
                    <span className="v1-step-title whitespace-nowrap">{st.label}</span>
                  </span>
                </Link>
              </Fragment>
            );
          })}
          <span className="mx-4 h-8 w-px shrink-0 bg-line" aria-hidden />
          <Link href={EXTRA.href} className="v1-hstep" data-state={active(EXTRA.href) ? "active" : "open"} aria-current={active(EXTRA.href) ? "page" : undefined}>
            <span className="v1-badge">심화</span>
            <span className="flex flex-col">
              <span className="v1-step-title whitespace-nowrap">{EXTRA.label}</span>
            </span>
          </Link>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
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
    </header>
  );
}

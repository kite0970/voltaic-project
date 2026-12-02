"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo, SoundToggle } from "../design/kit";
import { EXTRA, STEPS } from "./flow";

/** 메뉴는 배우는 순서대로 놓고, 메뉴마다 무엇을 하는 곳인지 한 줄로 같이 보여 준다 */
export const MENU = [...STEPS.map((s) => ({ href: s.href, label: s.label, desc: s.desc, no: s.no as number | null })), { ...EXTRA, no: null }];

export function SiteHeader() {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(href + "/");
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-5 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="VOLTAIC 처음 화면">
          <Logo />
          <span className="text-[18px] font-extrabold tracking-[-0.02em] text-ink">VOLTAIC</span>
        </Link>
        <nav aria-label="주요 메뉴" className="-mb-px flex h-full min-w-0 flex-1 items-stretch overflow-x-auto">
          {MENU.map((m, i) => {
            const on = active(m.href);
            return (
              <Link
                key={m.href}
                href={m.href}
                aria-current={on ? "page" : undefined}
                className={`group flex shrink-0 flex-col justify-center border-b-2 px-3 transition-colors ${on ? "border-primary" : "border-transparent hover:border-line-strong"} ${m.no === null && i > 0 ? "relative ml-3 before:absolute before:inset-y-4 before:-left-1.5 before:w-px before:bg-line" : ""}`}
              >
                <span className={`flex items-center gap-1.5 text-body font-bold leading-5 ${on ? "text-primary" : "text-ink group-hover:text-primary"}`}>
                  {m.no !== null ? (
                    <span className={`num flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${on ? "bg-primary text-primary-ink" : "bg-surface-sunken text-ink-3 ring-1 ring-line"}`}>{m.no}</span>
                  ) : (
                    <span className="rounded-sm bg-surface-sunken px-1 text-[10px] font-bold leading-4 text-ink-3 ring-1 ring-line">심화</span>
                  )}
                  {m.label}
                </span>
                <span className={`hidden pl-[22px] text-[11px] leading-4 lg:block ${on ? "text-primary/80" : "text-ink-3"}`}>{m.desc}</span>
              </Link>
            );
          })}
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

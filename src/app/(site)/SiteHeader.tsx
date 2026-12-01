"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo, SoundToggle } from "../design/kit";

/** 메뉴마다 무엇을 하는 곳인지 한 줄로 같이 보여 준다 */
export const MENU = [
  { href: "/", label: "회로 만들기", desc: "부품을 놓고 이어서 실행해요" },
  { href: "/lessons", label: "강의", desc: "도면을 보며 차근차근 배워요" },
  { href: "/parts", label: "부품", desc: "생김새와 쓰임을 찾아봐요" },
  { href: "/exam", label: "전기기능사", desc: "실기 회로를 직접 돌려 봐요" },
] as const;

export function SiteHeader() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="VOLTAIC 처음으로">
          <Logo />
          <span className="text-[18px] font-extrabold tracking-[-0.02em] text-ink">VOLTAIC</span>
        </Link>
        <nav aria-label="주요 메뉴" className="-mb-px flex h-full min-w-0 flex-1 items-stretch gap-1 overflow-x-auto">
          {MENU.map((m) => {
            const on = active(m.href);
            return (
              <Link
                key={m.href}
                href={m.href}
                aria-current={on ? "page" : undefined}
                className={`group flex shrink-0 flex-col justify-center border-b-2 px-3 transition-colors ${on ? "border-primary" : "border-transparent hover:border-line-strong"}`}
              >
                <span className={`text-body font-bold leading-5 ${on ? "text-primary" : "text-ink group-hover:text-primary"}`}>{m.label}</span>
                <span className={`hidden text-[11px] leading-4 md:block ${on ? "text-primary/80" : "text-ink-3"}`}>{m.desc}</span>
              </Link>
            );
          })}
        </nav>
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <SoundToggle />
        </div>
      </div>
    </header>
  );
}

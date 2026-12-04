import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-start justify-between gap-8 px-4 py-10 sm:px-6">
        <div>
          <BrandLogo compactOnly />
          <p className="mt-2 max-w-[380px] text-body text-ink-2">부품을 알고, 회로를 이어 보고, 만들기 전에 점검하는 전기 회로 연습장</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-body text-ink-2">
          <li>
            <Link href="/me" className="hover:text-primary">
              내 기록 보기
            </Link>
          </li>
          <li>
            <a href="https://raw.githack.com/kite0970/voltaic-project/design-system/volume1-design-system/index.html" target="_blank" rel="noopener" className="hover:text-primary">
              디자인 시스템
            </a>
          </li>
          <li>
            <Link href="/exam" className="hover:text-primary">
              전기기능사
            </Link>
          </li>
        </ul>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[1440px] px-4 py-4 text-caption text-ink-3 sm:px-6">© 2026 Volume. 1</p>
      </div>
    </footer>
  );
}

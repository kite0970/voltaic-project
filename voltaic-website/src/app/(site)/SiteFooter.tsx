"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PORTALS } from "@/lib/asset";
import { btn } from "../design/kit";
import { BrandLogo } from "./BrandLogo";
import { toTop } from "./Frame";
import { EXTRA, STEPS } from "./flow";
import { WireBand } from "./WireBand";

const REPO = "https://github.com/kite0970/voltaic-project";
const DS = "https://raw.githack.com/kite0970/voltaic-project/design-system/volume1-design-system/index.html";

/** 홈 맨 아래: Volume. 1 다크 클로저와 하단 바. 사이트가 무엇이고 누구를 위한 곳인지, 이용 정보를 담는다 */
function HomeCloser() {
  return (
    <footer className="dark-closer">
      <WireBand bus={8} sym="switch" dark />
      <div className="section-grid px-(--section-pad-x) pt-4">
        <div className="section-content">
          <h2 className="text-hero font-bold text-white [text-wrap:balance]">처음 배우는 전기 회로, Volume. 1에서 시작하십시오.</h2>
          <p className="mt-(--gap-head-body-hero) text-lead text-[#f4f4f2cc]">
            Volume. 1은 전기를 처음 배우는 중고등학생과 대학생, 메이커 수업을 준비하는 교사, 전기기능사 실기를 앞둔 수험생을 위한 학습 사이트입니다. 설치와 회원 가입 없이 브라우저에서 바로 사용할 수 있습니다.
          </p>
          <div className="mt-(--gap-body-action) flex flex-wrap gap-3">
            <Link href="/parts" className={btn.primary}>
              <span className="h-2 w-2 rounded-full bg-ink" />
              1단계 부품부터 시작
            </Link>
            <Link href="/exam" className="inline-flex h-10 items-center justify-center rounded-sm border-[1.5px] border-[#f4f4f259] px-4 text-body font-semibold text-white hover:border-white">
              전기기능사 실기 보기
            </Link>
          </div>
          <nav aria-label="사이트 안내" className="mt-(--group-block-lg) grid gap-8 sm:grid-cols-3">
            <div>
              <p className="num text-[12px] font-bold text-accent">학습 순서</p>
              <ul className="mt-3 flex flex-col gap-2 text-body">
                {STEPS.map((s) => (
                  <li key={s.no}>
                    <Link href={s.href} className="text-[#f4f4f2cc] hover:text-white">
                      {s.no}단계 {s.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={EXTRA.href} className="text-[#f4f4f2cc] hover:text-white">
                    심화 {EXTRA.label}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="num text-[12px] font-bold text-accent">연결 사이트 · 도움</p>
              <ul className="mt-3 flex flex-col gap-2 text-body">
                <li>
                  <a href={PORTALS.lab.href} className="text-[#f4f4f2cc] hover:text-accent">
                    {PORTALS.lab.label}
                  </a>
                </li>
                <li>
                  <a href={PORTALS.vr.href} className="text-[#f4f4f2cc] hover:text-accent">
                    {PORTALS.vr.label}
                  </a>
                </li>
                <li>
                  <Link href="/me" className="text-[#f4f4f2cc] hover:text-white">
                    내 기록 보기
                  </Link>
                </li>
                <li>
                  <a href="?reset" className="text-[#f4f4f2cc] hover:text-white">
                    저장된 기록 초기화
                  </a>
                </li>
                <li>
                  <a href={DS} target="_blank" rel="noopener" className="text-[#f4f4f2cc] hover:text-white">
                    디자인 시스템
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="num text-[12px] font-bold text-accent">만든 곳</p>
              <ul className="mt-3 flex flex-col gap-2 text-body text-[#f4f4f2cc]">
                <li>Volume. 1 프로젝트 팀</li>
                <li>
                  <a href={REPO} target="_blank" rel="noopener" className="hover:text-white">
                    GitHub 저장소
                  </a>
                </li>
                <li>3D 사물 모델 Poly Haven (CC0)</li>
              </ul>
            </div>
          </nav>
        </div>
        <aside className="section-rail closer-rail" aria-label="이용 안내">
          <button onClick={toTop} className="rail-btn closer-btn">
            맨 위로 <span aria-hidden>↑</span>
          </button>
          <p className="num text-[12px] font-bold text-accent">이용 안내</p>
          <dl className="flex flex-col">
            {[
              ["대상", "전기 회로 입문자"],
              ["이용료", "무료"],
              ["설치", "필요 없음"],
              ["기록", "이 브라우저에 저장"],
              ["권장 환경", "최신 Chrome, Edge, Safari"],
            ].map(([k, val]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-[#f4f4f21f] py-2.5 text-caption">
                <dt className="text-[#f4f4f299]">{k}</dt>
                <dd className="num font-bold text-white">{val}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
      <div className="mt-16 flex flex-wrap items-stretch border-t border-[#f4f4f233] text-caption">
        <span className="num flex items-center bg-accent px-5 py-3 text-[13px] font-bold text-ink">VOLUME. 1 (vol.1)</span>
        <span className="flex flex-1 items-center px-5 py-3 text-[#f4f4f2cc]">
          전기 회로 입문 학습 사이트 / 글꼴 KIMM(공공누리 1유형), EliceDigitalBaeum(OFL), JetBrains Mono(OFL) / © 2026 Volume. 1
        </span>
        <span className="num flex items-center border-l border-[#f4f4f233] px-5 py-3 text-[#f4f4f299]">DOC: VOL1-WEB-1.0</span>
      </div>
    </footer>
  );
}

export function SiteFooter() {
  const path = usePathname();
  if (path === "/") return <HomeCloser />;
  return (
    <footer className="v1-ground">
      <WireBand bus={7} />
      <div className="flex w-full flex-wrap items-start justify-between gap-8 px-(--section-pad-x) pb-12 pt-4">
        <div>
          <BrandLogo compactOnly />
          <p className="mt-3 text-body text-ink-2">부품을 알고, 회로를 이어 보고, 만들기 전에 점검하는 전기 회로 연습장</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-body text-ink-2">
          <li>
            <a href={PORTALS.lab.href} className="hover:text-primary">
              {PORTALS.lab.label}
            </a>
          </li>
          <li>
            <a href={PORTALS.vr.href} className="hover:text-primary">
              {PORTALS.vr.label}
            </a>
          </li>
          <li>
            <Link href="/me" className="hover:text-primary">
              내 기록 보기
            </Link>
          </li>
          <li>
            <a href={DS} target="_blank" rel="noopener" className="hover:text-primary">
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
      <p className="w-full px-(--section-pad-x) pb-6 text-caption text-ink-3">© 2026 Volume. 1</p>
    </footer>
  );
}

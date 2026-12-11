import { WireBand } from "./WireBand";

/** 페이지 머리: Volume. 1 히어로 구성. 전선 여백(히어로 높이) 아래에 태그, 큰 제목을 위에 붙이고, 설명은 L4(clamp 64~112px) 아래 */
export function PageHead({ eyebrow, title, desc, aside }: { eyebrow: string; title: string; desc: string; aside?: React.ReactNode }) {
  return (
    <div className="v1-ground">
      <WireBand bus={0} hero />
      <div className="flex w-full flex-wrap items-start justify-between gap-8 px-(--section-pad-x) pb-4 pt-4">
        <div className="min-w-0">
          <span className="v1-tag">{eyebrow}</span>
          <h1 className="mt-(--gap-kicker-head) text-hero font-bold text-ink [text-wrap:balance]">{title}</h1>
          <p className="mt-(--gap-head-body-hero) text-lead text-ink-2">{desc}</p>
        </div>
        {aside}
      </div>
    </div>
  );
}

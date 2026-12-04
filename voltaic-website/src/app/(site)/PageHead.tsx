import { WireBand } from "./WireBand";

/** 페이지 머리: Volume. 1 히어로 구성. 태그 칩, 큰 제목, 설명을 넉넉한 간격으로 */
export function PageHead({ eyebrow, title, desc, aside }: { eyebrow: string; title: string; desc: string; aside?: React.ReactNode }) {
  return (
    <div className="border-b border-line bg-surface bg-[image:var(--raster-tone)]">
      <WireBand bus={0} hero />
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-8 px-(--page-edge) pb-14 pt-4">
        <div>
          <span className="v1-tag">{eyebrow}</span>
          <h1 className="mt-6 text-hero font-bold text-ink [text-wrap:balance]">{title}</h1>
          <p className="mt-(--gap-head-body) max-w-[600px] text-lead text-ink-2">{desc}</p>
        </div>
        {aside}
      </div>
    </div>
  );
}

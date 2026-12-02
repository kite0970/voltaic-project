/** 페이지 머리: 지금 어느 메뉴인지와 여기서 무엇을 하는지 한 줄 */
export function PageHead({ eyebrow, title, desc, aside }: { eyebrow: string; title: string; desc: string; aside?: React.ReactNode }) {
  return (
    <div className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-4 px-4 py-6 sm:px-6">
        <div>
          <p className="text-caption font-semibold text-primary">{eyebrow}</p>
          <h1 className="mt-1 text-display font-bold tracking-[-0.02em] text-ink">{title}</h1>
          <p className="mt-1 max-w-[640px] text-body text-ink-2">{desc}</p>
        </div>
        {aside}
      </div>
    </div>
  );
}

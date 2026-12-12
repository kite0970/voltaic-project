/** 완료 표시. 글자 기호 대신 SVG로 그려 글꼴과 상관없이 같은 모양으로 보인다 */
export function CheckMark({ size = 10, label }: { size?: number; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className="inline-block shrink-0">
      <path d="M2 6.4 L4.8 9 L10 3.2" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

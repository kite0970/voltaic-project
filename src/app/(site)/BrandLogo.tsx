/** Volume. 1 로고 (design-system 브랜치 index.html의 SVG 그대로). 넓은 화면은 Volume. 1, 좁은 화면은 vol.1 */
export function BrandLogo({ compactOnly = false }: { compactOnly?: boolean }) {
  return (
    <>
      {!compactOnly && (
        <svg className="hidden sm:block" width="166" height="32" viewBox="0 0 166 32" fill="none" role="img" aria-label="Volume. 1">
          <rect x="1" y="1" width="164" height="30" rx="3" fill="#FFFFFF" stroke="#111315" strokeWidth="1.5" />
          <path d="M12 9L17.5 23L23 9" stroke="#111315" strokeWidth="2.4" strokeLinecap="square" strokeLinejoin="miter" />
          <text x="27" y="21.5" fill="#111315" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700" letterSpacing="-0.4">
            olume
          </text>
          <circle cx="94" cy="18.5" r="5" fill="#F7F249" stroke="#111315" strokeWidth="1.8" />
          <line x1="99" y1="18.5" x2="114" y2="18.5" stroke="#111315" strokeWidth="1.5" />
          <rect x="114" y="6" width="42" height="20" rx="2" fill="#111315" />
          <text x="135" y="20.5" textAnchor="middle" fill="#F7F249" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">
            01
          </text>
        </svg>
      )}
      <svg className={compactOnly ? "block" : "block sm:hidden"} width="92" height="32" viewBox="0 0 92 32" fill="none" role="img" aria-label="vol.1">
        <rect x="1" y="1" width="90" height="30" rx="3" fill="#111315" stroke="#111315" strokeWidth="1.5" />
        <text x="13" y="21" fill="#FFFFFF" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">
          vol
        </text>
        <circle cx="55" cy="18.5" r="4.5" fill="#F7F249" />
        <text x="65" y="21" fill="#F7F249" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">
          1
        </text>
      </svg>
    </>
  );
}

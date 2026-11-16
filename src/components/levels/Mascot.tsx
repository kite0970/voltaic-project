/** 게임형 수준의 안내 캐릭터 ‘볼티’ (번개 모양) */
export function Mascot({ size = 56, mood = "happy" }: { size?: number; mood?: "happy" | "wow" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="mascot-bob shrink-0" aria-hidden>
      <path d="M36 4 L14 36 H30 L26 60 L50 26 H34 Z" fill="#facc15" stroke="#0F172A" strokeWidth={3} strokeLinejoin="round" />
      <circle cx={28} cy={30} r={3} fill="#0F172A" />
      <circle cx={37} cy={30} r={3} fill="#0F172A" />
      <circle cx={29} cy={29} r={1} fill="#fff" />
      <circle cx={38} cy={29} r={1} fill="#fff" />
      {mood === "wow" ? (
        <ellipse cx={32.5} cy={38} rx={2.5} ry={3} fill="#0F172A" />
      ) : (
        <path d="M28 36 Q32.5 41 37 36" stroke="#0F172A" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      )}
      <circle cx={23} cy={35} r={2.5} fill="#fb923c" opacity={0.6} />
      <circle cx={42} cy={35} r={2.5} fill="#fb923c" opacity={0.6} />
    </svg>
  );
}

export function SpeechBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative rounded-2xl rounded-tl-sm border-2 border-[#0F172A]/10 bg-amber-50 px-3.5 py-2.5 text-[13px] font-bold leading-relaxed text-[#0F172A]">
      {children}
    </div>
  );
}

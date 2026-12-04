/** Volume. 1 구역 위 전선 띠: 흐린 직각 전선, 레몬 통전 펄스, 오른쪽 기호와 BUS 번호 (design-system app.js 그대로 옮김) */
const ROUTES = [
  { main: "M 0 28 L 340 28 L 368 54 L 1060 54 L 1088 28 L 1440 28", ret: "M 0 36 L 332 36 L 360 62 L 1068 62 L 1096 36 L 1440 36", nodes: [[368, 54], [1060, 54]] },
  { main: "M 0 54 L 220 54 L 248 22 L 920 22 L 948 54 L 1440 54", ret: "M 0 62 L 228 62 L 256 30 L 912 30 L 940 62 L 1440 62", nodes: [[248, 22], [920, 22]] },
  { main: "M 0 24 L 520 24 L 548 56 L 1180 56 L 1208 24 L 1440 24", ret: "M 0 32 L 512 32 L 540 64 L 1188 64 L 1216 32 L 1440 32", nodes: [[548, 56], [1180, 56]] },
  { main: "M 0 56 L 180 56 L 208 24 L 780 24 L 808 56 L 1440 56", ret: "M 0 64 L 188 64 L 216 32 L 772 32 L 800 64 L 1440 64", nodes: [[208, 24], [808, 56]] },
];

export type WireSym = "switch" | "resistor" | "capacitor" | "diode" | "fuse" | "ground" | "bridge";

function Sym({ k }: { k: WireSym }) {
  const s = { stroke: "currentColor", strokeWidth: 2, fill: "none" } as const;
  return (
    <svg width="52" height="30" viewBox="0 0 64 40" fill="none" aria-hidden>
      {k === "switch" && (
        <>
          <line x1="0" y1="20" x2="14" y2="20" {...s} />
          <circle cx="16" cy="20" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <line x1="19" y1="17" x2="45" y2="8" {...s} strokeLinecap="round" />
          <circle cx="48" cy="20" r="3.5" fill="#F7F249" stroke="currentColor" strokeWidth="1.8" />
          <line x1="52" y1="20" x2="64" y2="20" {...s} />
        </>
      )}
      {k === "resistor" && <path d="M 0 20 L 10 20 L 15 11 L 23 29 L 31 11 L 39 29 L 47 11 L 52 20 L 64 20" {...s} />}
      {k === "capacitor" && (
        <>
          <line x1="0" y1="20" x2="26" y2="20" {...s} />
          <line x1="26" y1="8" x2="26" y2="32" stroke="currentColor" strokeWidth="2.2" />
          <line x1="38" y1="8" x2="38" y2="32" stroke="currentColor" strokeWidth="2.2" />
          <line x1="38" y1="20" x2="64" y2="20" {...s} />
        </>
      )}
      {k === "diode" && (
        <>
          <line x1="0" y1="20" x2="20" y2="20" {...s} />
          <polygon points="20,11 41,20 20,29" fill="#F7F249" stroke="currentColor" strokeWidth="1.8" />
          <line x1="43" y1="10" x2="43" y2="30" stroke="currentColor" strokeWidth="2.2" />
          <line x1="43" y1="20" x2="64" y2="20" {...s} />
        </>
      )}
      {k === "fuse" && (
        <>
          <line x1="0" y1="20" x2="14" y2="20" {...s} />
          <rect x="14" y="13" width="36" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <line x1="14" y1="20" x2="50" y2="20" stroke="currentColor" strokeWidth="1.4" />
          <line x1="50" y1="20" x2="64" y2="20" {...s} />
        </>
      )}
      {k === "ground" && (
        <>
          <line x1="0" y1="20" x2="64" y2="20" {...s} />
          <circle cx="32" cy="20" r="3" fill="#F7F249" stroke="currentColor" strokeWidth="1.6" />
          <line x1="32" y1="23" x2="32" y2="29" stroke="currentColor" strokeWidth="1.8" />
          <line x1="21" y1="29" x2="43" y2="29" stroke="currentColor" strokeWidth="1.8" />
          <line x1="25" y1="33" x2="39" y2="33" stroke="currentColor" strokeWidth="1.6" />
          <line x1="29" y1="37" x2="35" y2="37" stroke="currentColor" strokeWidth="1.4" />
        </>
      )}
      {k === "bridge" && (
        <>
          <line x1="32" y1="4" x2="32" y2="36" stroke="currentColor" strokeWidth="1.4" opacity="0.5" />
          <line x1="0" y1="20" x2="20" y2="20" {...s} />
          <path d="M 20 20 A 12 12 0 0 1 44 20" {...s} />
          <line x1="44" y1="20" x2="64" y2="20" {...s} />
        </>
      )}
    </svg>
  );
}

const SYMS: WireSym[] = ["switch", "resistor", "capacitor", "diode", "fuse", "ground", "bridge"];

export function WireBand({ bus, route, sym, hero = false, dark = false }: { bus: number; route?: number; sym?: WireSym; hero?: boolean; dark?: boolean }) {
  const r = ROUTES[(route ?? bus) % ROUTES.length];
  const k = sym ?? SYMS[bus % SYMS.length];
  return (
    <div className={`wire-ambient ${hero ? "is-hero" : ""} ${dark ? "is-dark" : ""}`} aria-hidden>
      <svg className="wire-ambient-svg" viewBox="0 0 1440 80" preserveAspectRatio="xMidYMid slice">
        <path className="wire-ambient-return" d={r.ret} />
        <path className="wire-ambient-main" d={r.main} />
        <path className="wire-ambient-pulse" d={r.main} />
        {r.nodes.map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r="3.5" fill="#F7F249" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
        ))}
      </svg>
      <div className="wire-ambient-badge">
        <Sym k={k} />
        <span className="wire-ambient-tag">BUS-{String(bus).padStart(2, "0")}</span>
      </div>
    </div>
  );
}
